using Authservice.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using Authservice.Hubs;
using Authservice.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// =======================
// SERVICES
// =======================

builder.Services.AddControllers();

builder.Services.AddSingleton<CouchDbService>();
builder.Services.AddSingleton<AesService>();
builder.Services.AddScoped<JwtService>();

builder.Services.AddSignalR();
builder.Services.AddHttpClient<NoticeDbService>();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("PostgresConnection")
    )
);

// =======================
// AUTH
// =======================

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            RoleClaimType = ClaimTypes.Role,

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    builder.Configuration["Jwt:Secret"]!
                )
            )
        };

        // 🔒 STRICT TOKEN + COOKIE VALIDATION
        options.Events = new JwtBearerEvents
        {
            // Always read JWT from header
            OnMessageReceived = context =>
            {
                var auth = context.Request.Headers["Authorization"].ToString();

                if (!string.IsNullOrEmpty(auth) &&
                    auth.StartsWith("Bearer "))
                {
                    context.Token = auth
                        .Substring("Bearer ".Length)
                        .Trim();
                }

                return Task.CompletedTask;
            },

            OnTokenValidated = async context =>
            {
                var email = context.Principal?
                    .FindFirst(ClaimTypes.Email)?.Value;

                var sessionId = context.Principal?
                    .FindFirst("sessionId")?.Value;

                // ✅ Read Tab ID
                var tabId = context.HttpContext.Request
                    .Headers["X-Tab-Id"]
                    .ToString();

                // Must have refresh cookie
                var refresh = context.HttpContext.Request
                    .Cookies["refreshToken"];

                if (string.IsNullOrEmpty(refresh))
                {
                    context.Fail("Missing refresh token");
                    return;
                }

                if (string.IsNullOrEmpty(email) ||
                    string.IsNullOrEmpty(sessionId) ||
                    string.IsNullOrEmpty(tabId)) 
                {
                    context.Fail("Invalid token");
                    return;
                }

                var couch = context.HttpContext.RequestServices
                    .GetRequiredService<CouchDbService>();

                var db = context.HttpContext.RequestServices
                    .GetRequiredService<AppDbContext>();

                var user = await couch
                    .GetUserByEmailAsync(email);

                // CouchDB session check
                if (user == null ||
                    user.SessionId != sessionId)
                {
                    context.Fail("Session expired");
                    return;
                }

                // ✅ TAB VALIDATION (IMPORTANT PART)
                var parts = user.SessionId.Split(':');

                if (parts.Length != 2 || parts[1] != tabId)
                {
                    context.Fail("Tab mismatch");
                    return;
                }

                // Postgres refresh validation
                var valid = await db.RefreshSessions
                    .AnyAsync(x =>
                        x.UserEmail == email &&
                        x.SessionId == sessionId &&
                        x.RefreshToken == refresh &&
                        x.ExpiresAt > DateTime.UtcNow
                    );

                if (!valid)
                {
                    context.Fail("Invalid refresh session");
                    return;
                }
            }
        };
    });

// =======================
// AUTHORIZATION
// =======================

builder.Services.AddAuthorization();

// =======================
// CORS
// =======================

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy
            .WithOrigins(
                "https://localhost:4200",   // ✅ Main (SSL)
                "http://localhost:4200"    // ✅ Fallback
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// =======================
// APP
// =======================

var app = builder.Build();

// Clear old sessions on start
using (var scope = app.Services.CreateScope())
{
    var couch = scope.ServiceProvider
        .GetRequiredService<CouchDbService>();

    await couch.ClearAllSessionsAsync();
}

app.UseCors("AllowAngular");

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<NoticeHub>("/noticehub");

app.Run();