using BiitSurveyMonkeyAPI.Data;
using BiitSurveyMonkeyAPI.Models;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace BiitSurveyMonkeyAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly DbHelper _db;
        private readonly IConfiguration _config;
        private readonly ILogger<AuthController> _logger;

        public AuthController(DbHelper db, IConfiguration config, ILogger<AuthController> logger)
        {
            _db = db;
            _config = config;
            _logger = logger;
        }

        // ✅ GET endpoint to test API and database
        [HttpGet("getAllUsers")]
        public async Task<IActionResult> GetAllUsers()
        {
            try
            {
                var connString = _config.GetConnectionString("DefaultConnection")
                    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found in configuration.");
                using var connection = new SqlConnection(connString);
                string sql = "SELECT User_id, User_name, User_Type, Email, Contact FROM Users";
                var users = await connection.QueryAsync<User>(sql);
                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GetAllUsers");
                return StatusCode(500, $"Error: {ex.Message}");
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            try
            {
                // 1. Role mapping logic
                int expectedType = request.Role.ToLower() switch
                {
                    "admin" => 1,
                    "teacher" => 2,
                    "student" => 3,
                    _ => -1
                };

                if (expectedType == -1) return BadRequest("Invalid role");

                // 2. Get user from database
                var user = await _db.GetUserForLoginAsync(request.UserId, expectedType);
                if (user == null)
                {
                    _logger.LogWarning("Login failed: User not found. UserId={UserId}, Role={Role}", request.UserId, request.Role);
                    return Unauthorized("Invalid ID/Email or role");
                }

                if (user.Password != request.Password)
                {
                    _logger.LogWarning("Login failed: Invalid password. UserId={UserId}", request.UserId);
                    return Unauthorized("Invalid password");
                }

                // 3. Generate JWT token
                var token = GenerateJwtToken(user);

                _logger.LogInformation("Login successful. UserId={UserId}, Role={Role}", user.User_id, request.Role);

                return Ok(new
                {
                    success = true,
                    token,
                    userId = user.User_id,
                    name = user.User_name,
                    email = user.Email,
                    role = request.Role,
                    userType = user.User_Type
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in Login. UserId={UserId}", request?.UserId);
                return StatusCode(500, $"Error: {ex.Message}");
            }
        }

        private string GenerateJwtToken(User user)
        {
            var jwtKey = _config["Jwt:Key"]
                ?? throw new InvalidOperationException("JWT Key 'Jwt:Key' not found in configuration.");

            var key = Encoding.ASCII.GetBytes(jwtKey);
            var tokenHandler = new JwtSecurityTokenHandler();

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.User_id),
                new Claim(ClaimTypes.Name, user.User_name),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.User_Type.ToString()),
                new Claim("userType", user.User_Type.ToString())
            };

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.AddHours(8),
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature)
            };

            var securityToken = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(securityToken);
        }
    }
}