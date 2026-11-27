namespace BiitSurveyMonkeyAPI.Models
{
    public class User
    {
        public string User_id { get; set; }
        public string User_name { get; set; }
        public int User_Type { get; set; }   // 1=Admin,2=Teacher,3=Student
        public string Email { get; set; }
        public string Password { get; set; }
        public string Contact { get; set; }
    }
}