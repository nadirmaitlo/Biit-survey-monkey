using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using BiitSurveyMonkeyAPI.Models;
using Dapper;
using System.Data;

namespace BiitSurveyMonkeyAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SurveyController : ControllerBase
    {
        private readonly string _connString;
        private readonly ILogger<SurveyController> _logger;

        public SurveyController(IConfiguration config, ILogger<SurveyController> logger)
        {
            _connString = config.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found in configuration.");
            _logger = logger;
        }

        // 1. Publish Survey API
        [HttpPost("publish")]
        public async Task<IActionResult> PublishSurvey([FromBody] SurveyRequest req)
        {
            if (req == null || req.Questions == null || req.Questions.Count == 0)
            {
                return BadRequest(new { success = false, message = "Survey data is incomplete." });
            }

            // Sirf 1st semester ke liye Marks (363 to 1100) set karna
            string disciplinesStr = req.TargetDisciplines ?? "";
            bool hasFirstSemester = disciplinesStr
                .Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Any(d => d.Trim() == "1" || d.Trim().Equals("1-8", StringComparison.OrdinalIgnoreCase));

            int? firstSemMarks = null;
            if (hasFirstSemester && req.Marks.HasValue)
            {
                int val = req.Marks.Value;
                if (val < 363) val = 363;
                if (val > 1100) val = 1100;
                firstSemMarks = val;
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();
            using var trans = conn.BeginTransaction();

            try
            {
                string surveySql = @"
                    INSERT INTO Survey(Survey_title, Status, Start_date, End_date, Created_by, Target_UserType, Target_Dept, Target_Disciplines, Target_Gender, section, CGPA, Marks) 
                    OUTPUT INSERTED.Survey_id 
                    VALUES (@surveyTitle, 'Pending', @startDate, @endDate, @createdBy, @targetUserType, @targetDept, @targetDisciplines, @targetGender, @section, @cgpa, @marks)";

                int surveyId = await conn.QuerySingleAsync<int>(surveySql, new
                {
                    surveyTitle = req.SurveyTitle,
                    startDate = req.StartDate,
                    endDate = req.EndDate,
                    createdBy = req.Created_By,
                    targetUserType = req.TargetUserType,
                    targetDept = req.TargetDept ?? "All",
                    targetDisciplines = req.TargetDisciplines ?? "All",
                    targetGender = string.IsNullOrEmpty(req.TargetGender) ? "All" : req.TargetGender,
                    section = req.Section ?? "All",
                    cgpa = req.CGPA,
                    marks = firstSemMarks
                }, trans);

                foreach (var q in req.Questions)
                {
                    string questionSql = @"
                        INSERT INTO Question (Survey_id, Question_type, Question_text) 
                        OUTPUT INSERTED.Question_id 
                        VALUES (@sid, @Type, @Text)";

                    int questionId = await conn.QuerySingleAsync<int>(questionSql, new
                    {
                        sid = surveyId,
                        Type = q.Type,
                        Text = q.Text
                    }, trans);

                    if ((q.Type == "MCQs" || q.Type == "True/False") && q.Options != null)
                    {
                        for (int i = 0; i < q.Options.Count; i++)
                        {
                            var opt = q.Options[i];
                            if (!string.IsNullOrWhiteSpace(opt))
                            {
                                string optSql = @"
                                    INSERT INTO Question_Options (Question_id, Option_text, Option_Order) 
                                    VALUES (@qid, @txt, @order)";

                                await conn.ExecuteAsync(optSql, new
                                {
                                    qid = questionId,
                                    txt = opt,
                                    order = i + 1
                                }, trans);
                            }
                        }
                    }
                }

                if (req.HasAlert && !string.IsNullOrEmpty(req.AlertDate) && !string.IsNullOrEmpty(req.AlertTime))
                {
                    string alertSql = @"
                        INSERT INTO Alert (User_id, [Date], [Time], has_alert, has_audience, Survey_id) 
                        VALUES (@UserId, @AlertDate, @AlertTime, @HasAlert, 1, @SurveyId)";

                    await conn.ExecuteAsync(alertSql, new
                    {
                        UserId = req.Created_By,
                        AlertDate = req.AlertDate,
                        AlertTime = req.AlertTime,
                        HasAlert = req.HasAlert ? 1 : 0,
                        SurveyId = surveyId
                    }, trans);
                }

                trans.Commit();
                return Ok(new { success = true, message = "Survey published successfully!", surveyId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error publishing survey");
                trans.Rollback();
                return StatusCode(500, new
                {
                    success = false,
                    message = "Database Error",
                    details = ex.Message
                });
            }
        }

        // 2. Republish Survey API
        [HttpPost("republish/{surveyId}")]
        public async Task<IActionResult> RepublishSurvey(string surveyId)
        {
            if (!int.TryParse(surveyId, out int parsedSurveyId))
            {
                return BadRequest(new { success = false, message = "Value must be an integer." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = "UPDATE Survey SET Status = 'Pending' WHERE Survey_id = @SurveyId";

            try
            {
                int rowsAffected = await conn.ExecuteAsync(sql, new { SurveyId = parsedSurveyId });
                if (rowsAffected > 0)
                {
                    return Ok(new { success = true, message = "Survey republished successfully!" });
                }
                return NotFound(new { success = false, message = "Survey not found." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 3. Get Surveys by Status API
        [HttpGet("getByStatus")]
        public async Task<IActionResult> GetByStatus([FromQuery] string status)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT 
                    s.Survey_id AS surveyId, 
                    s.Survey_title AS surveyTitle, 
                    s.Created_by AS createdBy, 
                    COALESCE(u.department, 'N/A') AS department,
                    s.Remarks AS remarks
                FROM Survey s
                LEFT JOIN Users u ON s.Created_by = u.User_id
                WHERE LOWER(s.Status) = LOWER(@Status)
                ORDER BY s.Survey_id DESC";

            try
            {
                var surveys = await conn.QueryAsync(sql, new { Status = status });
                return Ok(surveys ?? new List<object>());
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 4. Update Survey Status API
        [HttpPost("updateStatus")]
        public async Task<IActionResult> UpdateSurveyStatus([FromBody] StatusUpdateRequest req)
        {
            if (req == null || req.SurveyId <= 0 || string.IsNullOrEmpty(req.Status))
            {
                return BadRequest(new { success = false, message = "Invalid data." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                UPDATE Survey 
                SET Status = @Status, 
                    Remarks = CASE WHEN LOWER(@Status) = 'rejected' THEN @Remarks ELSE Remarks END 
                WHERE Survey_id = @SurveyId";

            try
            {
                int rowsAffected = await conn.ExecuteAsync(sql, new
                {
                    Status = req.Status,
                    Remarks = req.Remarks,
                    SurveyId = req.SurveyId
                });
                if (rowsAffected > 0)
                {
                    return Ok(new { success = true, message = "Status updated successfully!" });
                }
                return NotFound(new { success = false, message = "Survey not found." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 5. Get User Surveys API (All statuses + Remarks)
        [HttpGet("getUserSurveys/{userId}")]
        public async Task<IActionResult> GetUserSurveys(string userId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT 
                    Survey_id AS SurveyId, 
                    Survey_title AS SurveyTitle, 
                    Status,
                    Remarks
                FROM Survey 
                WHERE Created_by = @UserId
                ORDER BY Survey_id DESC";

            try
            {
                var surveys = await conn.QueryAsync(sql, new { UserId = userId });
                return Ok(surveys ?? new List<object>());
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
        
        // 6. Survey History API (Only completed/expired surveys for re-publish)
        [HttpGet("history")]
        public async Task<IActionResult> GetSurveyHistory()
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string surveySql = @"
                SELECT 
                    Survey_id AS id, 
                    Survey_title AS title, 
                    Status AS status,
                    Start_date AS startDate,
                    End_date AS endDate,
                    Target_UserType AS targetUserType, 
                    Target_Dept AS targetDept,
                    Target_Disciplines AS targetDisciplines,
                    Target_Gender AS targetGender,
                    section AS [section],
                    CGPA AS cgpa,
                    Marks AS marks,
                    YEAR(Start_date) AS year
                FROM Survey
                WHERE LOWER(COALESCE(Status, '')) = 'expired'
                   OR (End_date IS NOT NULL AND End_date < GETDATE())
                ORDER BY Survey_id DESC";

            try
            {
                var surveys = (await conn.QueryAsync(surveySql)).ToList();
                var resultList = new List<object>();

                foreach (var s in surveys)
                {
                    var dict = (IDictionary<string, object>)s;
                    int sId = Convert.ToInt32(dict["id"]);

                    string questionSql = "SELECT Question_id AS id, Question_text AS text, Question_type AS type FROM Question WHERE Survey_id = @SurveyId";
                    var questions = (await conn.QueryAsync(questionSql, new { SurveyId = sId })).ToList();

                    var formattedQuestions = new List<object>();
                    foreach (var q in questions)
                    {
                        var qDict = (IDictionary<string, object>)q;
                        int qId = Convert.ToInt32(qDict["id"]);
                        string qType = qDict["type"]?.ToString() ?? "MCQs";

                        List<string> options = new List<string>();
                        if (qType == "MCQs")
                        {
                            string optionSql = "SELECT Option_text FROM Question_Options WHERE Question_id = @QId ORDER BY Option_Order";
                            options = (await conn.QueryAsync<string>(optionSql, new { QId = qId })).ToList();
                        }
                        else
                        {
                            options = new List<string> { "True", "False" };
                        }

                        formattedQuestions.Add(new
                        {
                            id = qId,
                            text = qDict["text"],
                            type = qType,
                            options = options
                        });
                    }

                    resultList.Add(new
                    {
                        id = sId,
                        title = dict["title"],
                        status = dict["status"],
                        startDate = dict["startDate"],
                        endDate = dict["endDate"],
                        year = dict["year"] != null ? Convert.ToInt32(dict["year"]) : 2026,
                        targetUserType = dict["targetUserType"],
                        targetDept = dict["targetDept"],
                        targetDisciplines = dict["targetDisciplines"],
                        targetGender = dict["targetGender"],
                        section = dict["section"],
                        cgpa = dict["cgpa"],
                        marks = dict["marks"],
                        questions = formattedQuestions
                    });
                }

                return Ok(resultList);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
        // 6b. Get Single Survey Details (Population + Questions)
        [HttpGet("getSurveyDetails/{surveyId}")]
        public async Task<IActionResult> GetSurveyDetails(int surveyId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT 
                    Survey_id AS id,
                    Survey_title AS title,
                    Status AS status,
                    Target_UserType AS targetUserType,
                    Target_Dept AS targetDept,
                    Target_Disciplines AS targetDisciplines,
                    Target_Gender AS targetGender,
                    section AS [section],
                    CGPA AS cgpa,
                    Marks AS marks,
                    YEAR(Start_date) AS year
                FROM Survey
                WHERE Survey_id = @SurveyId";

            try
            {
                var detail = await conn.QueryFirstOrDefaultAsync(sql, new { SurveyId = surveyId });
                if (detail == null)
                    return NotFound(new { success = false, message = "Survey not found." });

                return Ok(detail);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 7. Submit Survey Response API
        [HttpPost("submitSurveyResponse")]
        public async Task<IActionResult> SubmitSurveyResponse([FromBody] SurveySubmissionRequest req)
        {
            if (req == null || req.SurveyId <= 0 || string.IsNullOrEmpty(req.UserId) || req.Answers == null || req.Answers.Count == 0)
            {
                return BadRequest(new { success = false, message = "Invalid submission data or missing user ID." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();
            using var trans = conn.BeginTransaction();

            try
            {
                foreach (var ans in req.Answers)
                {
                    string getOptionIdSql = "SELECT Option_id FROM Question_Options WHERE Question_id = @QId AND Option_text = @OptText";
                    int? optionId = await conn.QueryFirstOrDefaultAsync<int?>(getOptionIdSql, new { QId = ans.QuestionId, OptText = ans.Answer }, trans);

                    string insertResponseSql = @"
                        INSERT INTO Survey_Responses (Survey_id, User_id, Question_id, Option_id, Answer_Text, Submitted_At) 
                        VALUES (@SurveyId, @UserId, @QuestionId, @OptionId, @AnswerText, GETDATE())";

                    await conn.ExecuteAsync(insertResponseSql, new
                    {
                        SurveyId = req.SurveyId,
                        UserId = req.UserId,
                        QuestionId = ans.QuestionId,
                        OptionId = optionId,
                        AnswerText = ans.Answer
                    }, trans);
                }

                trans.Commit();
                return Ok(new { success = true, message = "Survey responses submitted successfully!" });
            }
            catch (Exception ex)
            {
                trans.Rollback();
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 8. Get Completed Surveys API
        [HttpGet("getCompletedSurveys/{userId}")]
        public async Task<IActionResult> GetCompletedSurveys(string userId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT DISTINCT Survey_id 
                FROM Survey_Responses 
                WHERE User_id = @UserId";

            try
            {
                var completedIds = await conn.QueryAsync<int>(sql, new { UserId = userId });
                return Ok(completedIds);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 9. Get My Submissions API
        [HttpGet("getMySubmissions/{userId}")]
        public async Task<IActionResult> GetMySubmissions(string userId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT DISTINCT s.Survey_id AS SurveyId, s.Survey_title AS SurveyTitle, MAX(sr.Submitted_At) AS SubmittedAt
                FROM Survey_Responses sr
                JOIN Survey s ON sr.Survey_id = s.Survey_id
                WHERE sr.User_id = @UserId
                GROUP BY s.Survey_id, s.Survey_title
                ORDER BY SubmittedAt DESC";

            try
            {
                var submissions = await conn.QueryAsync(sql, new { UserId = userId });
                return Ok(submissions ?? new List<object>());
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 10. Submit Feedback API
        [HttpPost("submitFeedback")]
        public async Task<IActionResult> SubmitFeedback([FromBody] FeedbackRequest req)
        {
            if (req == null || req.SurveyId <= 0 || string.IsNullOrEmpty(req.UserId))
            {
                return BadRequest(new { success = false, message = "Invalid feedback data." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                INSERT INTO Feedback (User_id, Survey_id, result) 
                VALUES (@UserId, @SurveyId, @Result)";

            try
            {
                await conn.ExecuteAsync(sql, new
                {
                    UserId = req.UserId,
                    SurveyId = req.SurveyId,
                    Result = req.Result
                });

                return Ok(new { success = true, message = "Feedback submitted successfully!" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 11. Get Survey Feedback API
        [HttpGet("getSurveyFeedback/{surveyId}")]
        public async Task<IActionResult> GetSurveyFeedback(string surveyId)
        {
            if (!int.TryParse(surveyId, out int parsedId))
            {
                return BadRequest(new { success = false, message = "Value must be an integer." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
                SELECT f.Feedback_id, f.User_id, u.User_name, f.result 
                FROM Feedback f
                JOIN Users u ON f.User_id = u.User_id
                WHERE f.Survey_id = @SurveyId";

            try
            {
                var feedbackList = await conn.QueryAsync(sql, new { SurveyId = parsedId });
                return Ok(feedbackList);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 12. Get Survey Results API
        [HttpGet("getSurveyResults/{surveyId}")]
        public async Task<IActionResult> GetSurveyResults(int surveyId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string qSql = "SELECT Question_id, Question_text FROM Question WHERE Survey_id = @SurveyId ORDER BY Order_Index";
            var questions = (await conn.QueryAsync<dynamic>(qSql, new { SurveyId = surveyId })).ToList();

            var surveyResults = new List<object>();

            foreach (var q in questions)
            {
                int qId = q.Question_id;
                string qText = q.Question_text;

                string ansSql = @"
                    SELECT 
                        qo.Option_text AS Label, 
                        COUNT(sr.Response_id) AS Value
                    FROM Question_Options qo
                    LEFT JOIN Survey_Responses sr ON qo.Option_id = sr.Option_id AND sr.Question_id = @QId
                    WHERE qo.Question_id = @QId
                    GROUP BY qo.Option_id, qo.Option_text, qo.Option_Order
                    ORDER BY qo.Option_Order";

                var optionsData = (await conn.QueryAsync<dynamic>(ansSql, new { QId = qId })).ToList();

                int totalResponses = optionsData.Sum(o => o.Value != null ? Convert.ToInt32(o.Value) : 0);

                var formattedOptions = optionsData.Select(o => {
                    int val = o.Value != null ? Convert.ToInt32(o.Value) : 0;
                    double percentage = totalResponses > 0 ? Math.Round((double)val / totalResponses * 100, 1) : 0.0;
                    return new
                    {
                        label = o.Label,
                        value = val,
                        percentage = percentage
                    };
                }).ToList();

                surveyResults.Add(new
                {
                    question = qText,
                    totalResponses = totalResponses,
                    data = formattedOptions
                });
            }

            return Ok(surveyResults);
        }

        // 13. Get Survey Questions API
        [HttpGet("getSurveyQuestions/{id}")]
        public async Task<IActionResult> GetSurveyQuestions(string id)
        {
            if (!int.TryParse(id, out int parsedId))
            {
                return BadRequest(new { success = false, message = "Value must be an integer." });
            }

            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string surveySql = "SELECT Survey_id AS Id, Survey_title AS Title FROM Survey WHERE Survey_id = @id";
            var survey = await conn.QueryFirstOrDefaultAsync(surveySql, new { id = parsedId });
            if (survey == null) return NotFound();

            string questionSql = @"
                SELECT Question_id AS Id, Question_text AS Text, Question_type AS Type
                FROM Question WHERE Survey_id = @id";
            var questions = (await conn.QueryAsync(questionSql, new { id = parsedId })).ToList();

            if (!questions.Any())
            {
                var emptyResult = new
                {
                    survey.Id,
                    survey.Title,
                    Questions = new List<object>()
                };
                return Ok(emptyResult);
            }

            var qIdsList = questions.Select(q => q.Id).ToList();
            var parameters = new DynamicParameters();
            for (int i = 0; i < qIdsList.Count; i++)
            {
                parameters.Add($"qId{i}", qIdsList[i]);
            }
            var inClause = string.Join(", ", Enumerable.Range(0, qIdsList.Count).Select(i => $"@qId{i}"));
            string optionsSql = @$"
                SELECT Question_id AS QuestionId, Option_text AS OptionText
                FROM Question_Options
                WHERE Question_id IN ({inClause})
                ORDER BY Option_Order";

            var options = await conn.QueryAsync(optionsSql, parameters);

            var optionsLookup = options
                .GroupBy(o => o.QuestionId)
                .ToDictionary(g => g.Key, g => g.Select(x => x.OptionText).ToList());

            var result = new
            {
                survey.Id,
                survey.Title,
                Questions = questions.Select(q => new
                {
                    q.Id,
                    q.Text,
                    Type = q.Type == "True/False" ? "True/False" : "MCQs",
                    Options = q.Type == "True/False"
                        ? new[] { "True", "False" }
                        : (optionsLookup.ContainsKey(q.Id) ? optionsLookup[q.Id] : new List<string>())
                })
            };

            return Ok(result);
        }

        // 14. Get My Surveys API
        [HttpGet("GetMySurveys")]
        public async Task<IActionResult> GetMySurveys(string userId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string userSql = "SELECT User_Type, department, Gender, Current_Semester, section, CGPA FROM Users WHERE User_id = @UserId";
            var currentUser = await conn.QueryFirstOrDefaultAsync<dynamic>(userSql, new { UserId = userId });

            if (currentUser == null) return NotFound(new { success = false, message = "User not found" });

            string userType = currentUser.User_Type != null ? currentUser.User_Type.ToString().Trim() : "";
            string department = currentUser.department != null ? currentUser.department.ToString().Trim() : "";
            string gender = currentUser.Gender != null ? currentUser.Gender.ToString().Trim() : "";
            string semester = currentUser.Current_Semester != null ? currentUser.Current_Semester.ToString().Trim() : "";
            string userSection = currentUser.section != null ? currentUser.section.ToString().Trim() : "";

            decimal userCgpa = 0.00m;
            if (currentUser.CGPA != null)
            {
                decimal.TryParse(currentUser.CGPA.ToString(), out userCgpa);
            }

            string sql = @"SELECT s.Survey_id, s.Survey_title, s.Status, s.Start_date, s.End_date, s.Created_by, 
                          s.Target_Dept, s.Target_Gender, s.Target_Disciplines, s.Target_UserType, 
                          s.section, s.CGPA 
                   FROM Survey s 
                   WHERE s.Status = 'approved' 
                   AND GETDATE() >= s.Start_date 
                   AND GETDATE() <= s.End_date 
                   ORDER BY s.Start_date DESC";

            try
            {
                var allSurveys = (await conn.QueryAsync<dynamic>(sql)).ToList();
                var filteredSurveys = new List<object>();

                foreach (var s in allSurveys)
                {
                    string targetUserType = s.Target_UserType != null ? s.Target_UserType.ToString().Trim() : "All";
                    string targetDept = s.Target_Dept != null ? s.Target_Dept.ToString().Trim() : "All";
                    string targetGender = s.Target_Gender != null ? s.Target_Gender.ToString().Trim() : "All";
                    string targetDisciplines = s.Target_Disciplines != null ? s.Target_Disciplines.ToString().Trim() : "All";
                    string targetSection = s.section != null ? s.section.ToString().Trim() : "All";

                    decimal targetCgpa = 0.00m;
                    if (s.CGPA != null)
                    {
                        decimal.TryParse(s.CGPA.ToString(), out targetCgpa);
                    }

                    bool matchUserType = targetUserType.Equals("All", StringComparison.OrdinalIgnoreCase) ||
                                         targetUserType.Equals(userType, StringComparison.OrdinalIgnoreCase) ||
                                         targetUserType.Equals("Targeted Student", StringComparison.OrdinalIgnoreCase);
                    if (!matchUserType) continue;

                    bool matchDept = false;

                    if (targetDept.Equals("All", StringComparison.OrdinalIgnoreCase) || targetDept.Contains("All", StringComparison.OrdinalIgnoreCase))
                    {
                        matchDept = true;
                    }
                    else
                    {
                        string cleanUserDept = department.ToLower().Replace(" ", "").Replace("(", "").Replace(")", "");

                        if (cleanUserDept.Contains("cs") || cleanUserDept.Contains("bsc") || cleanUserDept.Contains("computer"))
                        {
                            cleanUserDept = "bsc";
                        }
                        else if (cleanUserDept.Contains("se") || cleanUserDept.Contains("software"))
                        {
                            cleanUserDept = "bsse";
                        }
                        else if (cleanUserDept.Contains("ai") || cleanUserDept.Contains("artificial"))
                        {
                            cleanUserDept = "bsai";
                        }
                        else if (cleanUserDept.Contains("it") || cleanUserDept.Contains("information"))
                        {
                            cleanUserDept = "bsit";
                        }

                        var targetList = targetDept.Split(',').Select(d => d.Trim().ToLower().Replace(" ", "")).ToList();

                        foreach (var target in targetList)
                        {
                            string cleanTarget = target;
                            if (cleanTarget.Contains("cs") || cleanTarget.Contains("bsc")) cleanTarget = "bsc";
                            else if (cleanTarget.Contains("se")) cleanTarget = "bsse";
                            else if (cleanTarget.Contains("ai")) cleanTarget = "bsai";
                            else if (cleanTarget.Contains("it")) cleanTarget = "bsit";

                            if (cleanUserDept == cleanTarget || target.Contains(department.ToLower()) || department.ToLower().Contains(target))
                            {
                                matchDept = true;
                                break;
                            }
                        }
                    }

                    if (!matchDept) continue;

                    bool matchSemester = targetDisciplines.Equals("All", StringComparison.OrdinalIgnoreCase) ||
                                         targetDisciplines.Split(',').Any(sem => sem.Trim().Equals(semester, StringComparison.OrdinalIgnoreCase));
                    if (!matchSemester) continue;

                    bool matchGender = false;

                    if (string.IsNullOrWhiteSpace(targetGender) ||
                        targetGender.Equals("All", StringComparison.OrdinalIgnoreCase) ||
                        targetGender.Contains("All", StringComparison.OrdinalIgnoreCase))
                    {
                        matchGender = true;
                    }
                    else
                    {
                        var targetGenderList = targetGender.Split(',').Select(g => g.Trim().ToUpper()).ToList();
                        string cleanUserGender = gender.Trim().ToUpper();

                        foreach (var tg in targetGenderList)
                        {
                            if (tg.Equals("ALL"))
                            {
                                matchGender = true;
                                break;
                            }

                            if (tg == cleanUserGender)
                            {
                                matchGender = true;
                                break;
                            }
                        }
                    }

                    if (!matchGender) continue;

                    bool matchSection = string.IsNullOrEmpty(targetSection) ||
                                        targetSection.Equals("All", StringComparison.OrdinalIgnoreCase) ||
                                        targetSection.Split(',').Any(sec => userSection.Equals(sec.Trim(), StringComparison.OrdinalIgnoreCase));
                    if (!matchSection) continue;

                    bool matchCgpa = true;
                    if (targetCgpa > 0.00m)
                    {
                        decimal minRange = 0.00m;
                        decimal maxRange = 4.00m;

                        if (targetCgpa >= 3.50m) { minRange = 3.50m; maxRange = 4.00m; }
                        else if (targetCgpa >= 3.00m) { minRange = 3.00m; maxRange = 3.49m; }
                        else if (targetCgpa >= 2.00m) { minRange = 2.00m; maxRange = 2.99m; }
                        else { minRange = 0.00m; maxRange = 1.99m; }

                        matchCgpa = userCgpa >= minRange && userCgpa <= maxRange;
                    }

                    if (!matchCgpa) continue;

                    filteredSurveys.Add(new
                    {
                        id = s.Survey_id,
                        title = s.Survey_title,
                        Status = s.Status,
                        End_date = s.End_date,
                        Created_by = s.Created_by
                    });
                }

                return Ok(filteredSurveys);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 15. Get All Records API (Rejected surveys exclude)
        [HttpGet("getAllRecords")]
        public async Task<IActionResult> GetAllRecords()
        {
            try
            {
                string sql = @"SELECT 
                        Survey_id AS surveyId, 
                        Survey_title AS surveyTitle, 
                        Created_by AS createdBy, 
                        Status AS status 
                       FROM Survey 
                       WHERE LOWER(COALESCE(Status, '')) != 'rejected'
                       ORDER BY Survey_id DESC";

                using (var conn = new SqlConnection(_connString))
                {
                    var records = await conn.QueryAsync(sql);
                    return Ok(records ?? new List<object>());
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // 16. Get Student/User Alerts API
        [HttpGet("getStudentAlerts/{userId}")]
        public async Task<IActionResult> GetStudentAlerts(string userId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
        SELECT DISTINCT
            s.Survey_id AS SurveyId, 
            s.Survey_title AS SurveyTitle, 
            s.Start_date AS AlertDate,
            CONVERT(VARCHAR(5), DATEADD(minute, -30, CAST(s.Start_date AS DATETIME)), 108) AS AlertTime,
            'Starting Soon (30 mins left)' AS AlertType
        FROM Survey s
        JOIN Users u ON u.User_id = @UserId
        WHERE s.Status = 'approved'
          AND DATEDIFF(minute, GETDATE(), s.Start_date) BETWEEN 0 AND 30
          
        UNION
        
        SELECT DISTINCT
            s.Survey_id AS SurveyId, 
            s.Survey_title AS SurveyTitle, 
            s.End_date AS AlertDate,
            CONVERT(VARCHAR(5), DATEADD(minute, -30, CAST(s.End_date AS DATETIME)), 108) AS AlertTime,
            'Ending Soon (30 mins left)' AS AlertType
        FROM Survey s
        JOIN Users u ON u.User_id = @UserId
        WHERE s.Status = 'approved'
          AND DATEDIFF(minute, GETDATE(), s.End_date) BETWEEN 0 AND 30";

            try
            {
                var alerts = await conn.QueryAsync(sql, new { UserId = userId });
                return Ok(alerts ?? new List<object>());
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 17. Department-wise Survey Comparison Results API
        [HttpGet("departmentComparison/{surveyId}")]
        public async Task<IActionResult> GetDepartmentComparison(int surveyId)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
        SELECT 
            u.department AS Department,
            q.Question_id AS QuestionId,
            q.Question_text AS QuestionText,
            qo.Option_text AS OptionText,
            COUNT(sr.Response_id) AS VoteCount
        FROM Survey_Responses sr
        JOIN Users u ON sr.User_id = u.User_id
        JOIN Question q ON sr.Question_id = q.Question_id
        JOIN Question_Options qo ON sr.Option_id = qo.Option_id
        WHERE sr.Survey_id = @SurveyId
        GROUP BY u.department, q.Question_id, q.Question_text, qo.Option_text, qo.Option_Order
        ORDER BY q.Question_id, u.department, qo.Option_Order";

            try
            {
                var rawData = await conn.QueryAsync(sql, new { SurveyId = surveyId });

                var formattedResult = rawData
                    .GroupBy(x => new { x.QuestionId, x.QuestionText })
                    .Select(qGroup => new
                    {
                        questionId = qGroup.Key.QuestionId,
                        questionText = qGroup.Key.QuestionText,
                        departments = qGroup.GroupBy(d => d.Department).Select(dGroup => new
                        {
                            department = dGroup.Key,
                            options = dGroup.Select(o => new
                            {
                                optionText = o.OptionText,
                                voteCount = o.VoteCount
                            }).ToList()
                        }).ToList()
                    }).ToList();

                return Ok(formattedResult);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 18. Survey-to-Survey Comparison API
        [HttpGet("surveyComparison")]
        public async Task<IActionResult> GetSurveyComparison([FromQuery] int surveyId1, [FromQuery] int surveyId2)
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = @"
        SELECT 
            s.Survey_id AS SurveyId,
            s.Survey_title AS SurveyTitle,
            q.Question_id AS QuestionId,
            q.Question_text AS QuestionText,
            qo.Option_text AS OptionText,
            COUNT(sr.Response_id) AS VoteCount
        FROM Survey s
        JOIN Question q ON s.Survey_id = q.Survey_id
        JOIN Question_Options qo ON q.Question_id = qo.Question_id
        LEFT JOIN Survey_Responses sr ON qo.Option_id = sr.Option_id
        WHERE s.Survey_id IN (@SurveyId1, @SurveyId2)
        GROUP BY s.Survey_id, s.Survey_title, q.Question_id, q.Question_text, qo.Option_text, qo.Option_Order
        ORDER BY q.Question_id, s.Survey_id, qo.Option_Order";

            try
            {
                var rawData = await conn.QueryAsync(sql, new { SurveyId1 = surveyId1, SurveyId2 = surveyId2 });

                var formattedResult = rawData
                    .GroupBy(x => new { x.QuestionId, x.QuestionText })
                    .Select(qGroup => new
                    {
                        questionId = qGroup.Key.QuestionId,
                        questionText = qGroup.Key.QuestionText,
                        surveys = qGroup.GroupBy(s => new { s.SurveyId, s.SurveyTitle }).Select(sGroup => new
                        {
                            surveyId = sGroup.Key.SurveyId,
                            surveyTitle = sGroup.Key.SurveyTitle,
                            options = sGroup.Select(o => new
                            {
                                optionText = o.OptionText,
                                voteCount = o.VoteCount
                            }).ToList()
                        }).ToList()
                    }).ToList();

                return Ok(formattedResult);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        // 19. Check and Update Expired Surveys API
        [HttpGet("checkAndUpdateExpiredSurveys")]
        public async Task<IActionResult> CheckAndUpdateExpiredSurveys()
        {
            using var conn = new SqlConnection(_connString);
            await conn.OpenAsync();

            string sql = "UPDATE Survey SET Status = 'Expired' WHERE End_date < GETDATE() AND Status != 'Expired'";

            try
            {
                int rowsAffected = await conn.ExecuteAsync(sql);
                return Ok(new { success = true, updatedCount = rowsAffected });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
    }
}