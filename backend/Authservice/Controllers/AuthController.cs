using Authservice.Models;
using Authservice.Services;
using Authservice.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;

namespace Authservice.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly CouchDbService _couch;
        private readonly AesService _aes;
        private readonly JwtService _jwt;
        private readonly AppDbContext _db;
        private readonly IWebHostEnvironment _env;

        public AuthController(
            CouchDbService couch,
            AesService aes,
            JwtService jwt,
            AppDbContext db,
            IWebHostEnvironment env)
        {
            _couch = couch;
            _aes = aes;
            _jwt = jwt;
            _db = db;
            _env = env;
        }

        private bool IsStrongPassword(string pwd)
        {
            return Regex.IsMatch(
                pwd,
                @"^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$"
            );
        }

        // ================= SIGNUP =================
        [HttpPost("signup")]
        public async Task<IActionResult> Signup([FromBody] SignupRequest request)
        {
            if (request == null)
                return BadRequest();

            if (!IsStrongPassword(request.Password))
                return BadRequest("Weak password");

            var existing = await _couch.GetUserByEmailAsync(request.Email);

            if (existing != null)
                return BadRequest("User already exists");

            var user = new User
            {
                Id = request.Email,
                FirstName = request.FirstName,
                LastName = request.LastName,
                Email = request.Email,
                Password = _aes.Encrypt(request.Password),
                Role = "user",
                IsApproved = false,
                IsLoggedIn = false
            };

            await _couch.CreateUserAsync(user);

            return Ok();
        }

       
        // ================= LOGIN =================
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginRequest request)
        {
            var deviceId = Request.Headers["X-Device-Id"].ToString();
            var tabId = Request.Headers["X-Tab-Id"].ToString();

            if (string.IsNullOrEmpty(deviceId))
                return Unauthorized("Missing device");

            if (string.IsNullOrEmpty(tabId))
                return Unauthorized("Missing tab");

            var user = await _couch.GetUserByEmailAsync(request.Email);

            if (user == null)
                return Unauthorized();

            if (!user.IsApproved)
                return Unauthorized();

            if (_aes.Decrypt(user.Password) != request.Password)
                return Unauthorized();

            // ================= FORCE LOGIN LOGIC =================

            if (!string.IsNullOrEmpty(user.SessionId))
            {
                // 🔥 Remove old refresh sessions
                var oldSessions = _db.RefreshSessions
                    .Where(x => x.UserEmail == user.Email);

                _db.RefreshSessions.RemoveRange(oldSessions);
                await _db.SaveChangesAsync();

                // 🔥 Reset old session
                user.SessionId = null;
                user.DeviceId = null;
                user.IsLoggedIn = false;

                await _couch.UpdateUserAsync(user);

              
                user = await _couch.GetUserByEmailAsync(request.Email);
            }

           

            var sessionGuid = Guid.NewGuid().ToString();

            user.SessionId = $"{sessionGuid}:{tabId}";
            user.DeviceId = deviceId;
            user.IsLoggedIn = true;

            await _couch.UpdateUserAsync(user);

            var accessToken = _jwt.GenerateToken(user);
            var refreshToken = _jwt.GenerateRefreshToken();

            await _db.RefreshSessions.AddAsync(new RefreshSession
            {
                UserEmail = user.Email,
                SessionId = user.SessionId,
                RefreshToken = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            });

            await _db.SaveChangesAsync();

            Response.Cookies.Append("refreshToken", refreshToken, new CookieOptions
            {
                HttpOnly = true,
                Secure = !_env.IsDevelopment(),
                SameSite = SameSiteMode.Lax,
                Expires = DateTime.UtcNow.AddDays(7)
            });

            return Ok(new
            {
                token = accessToken,
                role = user.Role
            });
        }

        // ================= REFRESH =================
        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh()
        {
            var cookie = Request.Cookies["refreshToken"];
            var tabId = Request.Headers["X-Tab-Id"].ToString(); // ✅ NEW

            if (string.IsNullOrEmpty(cookie))
                return Unauthorized();

            if (string.IsNullOrEmpty(tabId)) // ✅ NEW
                return Unauthorized();

            var session = await _db.RefreshSessions
                .FirstOrDefaultAsync(x =>
                    x.RefreshToken == cookie &&
                    x.ExpiresAt > DateTime.UtcNow);

            if (session == null)
                return Unauthorized();

            var user = await _couch.GetUserByEmailAsync(session.UserEmail);

            if (user == null || user.SessionId != session.SessionId)
                return Unauthorized();

            // ✅ Validate tab
            var parts = user.SessionId.Split(':');

            if (parts.Length != 2 || parts[1] != tabId)
                return Unauthorized("Tab changed");

            var token = _jwt.GenerateToken(user);

            return Ok(new { token });
        }

        // ================= LOGOUT =================
        [Authorize]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            var email = User.FindFirst(ClaimTypes.Email)?.Value;

            if (email == null)
                return Unauthorized();

            var user = await _couch.GetUserByEmailAsync(email);

            if (user == null)
                return NotFound();

            user.SessionId = null;
            user.DeviceId = null;
            user.IsLoggedIn = false;

            await _couch.UpdateUserAsync(user);

            var sessions = _db.RefreshSessions
                .Where(x => x.UserEmail == email);

            _db.RefreshSessions.RemoveRange(sessions);

            await _db.SaveChangesAsync();

            Response.Cookies.Delete("refreshToken");

            return Ok();
        }
    }
}