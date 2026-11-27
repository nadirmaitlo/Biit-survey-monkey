using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using BiitSurveyMonkeyAPI.Data;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Microsoft.Data.SqlClient;
using Dapper;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// DB Helper
builder.Services.AddScoped<DbHelper>();

// 🔔 Background Service properly registered BEFORE app.Build()
builder.Services.AddHostedService<SurveyAlertBackgroundService>();

// JWT
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key 'Jwt:Key' not found in configuration.");
var key = Encoding.ASCII.GetBytes(jwtKey);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };
});

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

// Swagger (always enable for testing)
app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();


// ================= SURVEY ALERT BACKGROUND SERVICE =================
public class SurveyAlertBackgroundService : BackgroundService
{
    private readonly IServiceProvider _services;
    private readonly string _connString;
    private readonly ILogger<SurveyAlertBackgroundService> _logger;

    public SurveyAlertBackgroundService(IServiceProvider services, IConfiguration configuration, ILogger<SurveyAlertBackgroundService> logger)
    {
        _services = services;
        _connString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found in configuration.");
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            // Har 1 minute baad check karega
            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);

            try
            {
                using var scope = _services.CreateScope();
                using var conn = new SqlConnection(_connString);
                await conn.OpenAsync(stoppingToken);

                // Wo alerts dhondo jinka waqt ho chuka hai aur abhi trigger nahi hue
                string sql = @"
                    SELECT a.Alert_id, a.Survey_id, a.User_id, a.[Date], a.[Time], s.Survey_title, s.Target_UserType, s.Target_Dept
                    FROM Alert a
                    JOIN Survey s ON a.Survey_id = s.Survey_id
                    WHERE a.has_alert = 1 
                      AND CAST(a.[Date] AS DATETIME) + CAST(a.[Time] AS DATETIME) <= GETDATE()";

                var pendingAlerts = await conn.QueryAsync(sql);

                foreach (var alert in pendingAlerts)
                {
                    int alertId = alert.Alert_id;
                    string surveyTitle = alert.Survey_title?.ToString() ?? "Unknown";
                    string targetUserType = alert.Target_UserType?.ToString() ?? "Unknown";
                    _logger.LogInformation("Sending Notification for Survey: {SurveyTitle} to Target Type: {TargetUserType}", surveyTitle, targetUserType);

                    // Mark alert as processed so it doesn't fire again
                    string updateSql = "UPDATE Alert SET has_alert = 0 WHERE Alert_id = @AlertId";
                    await conn.ExecuteAsync(updateSql, new { AlertId = alertId });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Background Alert Error");
            }
        }
    }
}