using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using BiitSurveyMonkeyAPI.Models;
using System.Data;

namespace BiitSurveyMonkeyAPI.Data
{
    public class DbHelper
    {
        private readonly string _connectionString;

        public DbHelper(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found in configuration.");
        }

        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        // Login: Get user by User_type and (User_id or Email)
        public async Task<User?> GetUserForLoginAsync(string userId, int userType)
        {
            using var connection = GetConnection();
            const string sql = @"
                SELECT * FROM Users 
                WHERE User_Type = @UserType 
                AND (User_id = @UserId OR Email = @UserId)";

            return await connection.QueryFirstOrDefaultAsync<User>(sql, new { UserType = userType, UserId = userId });
        }
    }
}