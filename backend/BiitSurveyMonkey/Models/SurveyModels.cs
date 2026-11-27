using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace BiitSurveyMonkeyAPI.Models
{
    // This is what the API receives from the Mobile App / Frontend
    public class SurveyRequest
    {
        public string SurveyTitle { get; set; }
        public string StartDate { get; set; }
        public string EndDate { get; set; }
        public string Created_By { get; set; }
        public string TargetUserType { get; set; }
        public string TargetDept { get; set; }

        [JsonPropertyName("targetDisciplines")]
        public string? TargetDisciplines { get; set; }

        [JsonPropertyName("targetGender")]
        public string? TargetGender { get; set; }

        // Database columns ke mutabiq fields
        public string? Section { get; set; }
        public decimal? CGPA { get; set; }
        public int? Marks { get; set; }

        public bool HasAlert { get; set; }
        public string AlertDate { get; set; }
        public string AlertTime { get; set; }
        public List<QuestionRequest> Questions { get; set; }
    }

    public class QuestionRequest
    {
        public string Type { get; set; }
        public string Text { get; set; }
        public List<string> Options { get; set; }
    }

    // This is used for the GetMySurveys list
    public class SurveyResponse
    {
        public int Survey_id { get; set; }
        public string Survey_title { get; set; }
        public string Status { get; set; }
        public DateTime End_date { get; set; }
        public string Created_by { get; set; }
    }

    // Core Survey Class (Matches your DB Table 'Survey')
    public class Survey
    {
        public string SurveyTitle { get; set; }
        public string StartDate { get; set; }
        public string EndDate { get; set; }
        public string Created_By { get; set; }
        public string TargetUserType { get; set; }
        public string TargetDept { get; set; }

        [Required(AllowEmptyStrings = true)]
        public string TargetDisciplines { get; set; }

        [Required(AllowEmptyStrings = true)]
        public string TargetGender { get; set; }

        public string Section { get; set; }
        public decimal CGPA { get; set; }
        public string Marital_status { get; set; }

        public bool HasAlert { get; set; }
        public string AlertDate { get; set; }
        public string AlertTime { get; set; }
        public List<QuestionRequest> Questions { get; set; }
    }

    public class UpdateStatusRequest
    {
        public int SurveyId { get; set; }
        public string Status { get; set; }
    }

    public class SurveySubmissionRequest
    {
        public int SurveyId { get; set; }
        public string UserId { get; set; }
        public List<AnswerItem> Answers { get; set; }
    }

    public class AnswerItem
    {
        public int QuestionId { get; set; }
        public string Answer { get; set; }
    }

    public class AlertRequest
    {
        public string UserId { get; set; }
        public int SurveyId { get; set; }
        public DateTime AlertDate { get; set; }
        public TimeSpan AlertTime { get; set; }
        public bool HasAlert { get; set; }
        public bool HasAudience { get; set; }
        public string PreviewMessage { get; set; }
    }

    public class AlertResponse
    {
        public int AlertId { get; set; }
        public string UserId { get; set; }
        public int SurveyId { get; set; }
        public DateTime Date { get; set; }
        public TimeSpan Time { get; set; }
        public bool HasAlert { get; set; }
        public bool HasAudience { get; set; }
    }

    public class TeacherTrendModel
    {
        public int SurveyYear { get; set; }
        public double AverageScore { get; set; }
        public int TotalResponses { get; set; }
    }

    public class BestTeacherModel
    {
        public string TeacherId { get; set; }
        public string TeacherName { get; set; }
        public double OverallScore { get; set; }
        public int TotalFeedbackCount { get; set; }
    }

    public class FeedbackRequest
    {
        public string UserId { get; set; }
        public int SurveyId { get; set; }
        public string Result { get; set; }
    }

    public class StatusUpdateRequest
    {
        public int SurveyId { get; set; }
        public string Status { get; set; }
        public string? Remarks { get; set; }

    }
}