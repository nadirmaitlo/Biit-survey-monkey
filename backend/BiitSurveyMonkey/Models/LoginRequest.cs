namespace BiitSurveyMonkeyAPI.Models
{
    public class LoginRequest
    {
        public string Role { get; set; }   // "Admin", "Teacher", "Student"
        public string UserId { get; set; } // User_id ya Email
        public string Password { get; set; }
    }
}