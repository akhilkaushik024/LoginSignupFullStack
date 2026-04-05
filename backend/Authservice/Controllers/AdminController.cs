using Microsoft.AspNetCore.Mvc;
using Authservice.Services;
using Authservice.Models;

namespace Authservice.Controllers
{
    [ApiController]
    [Route("api/admin")]
    public class AdminController : ControllerBase
    {
        private readonly CouchDbService _couch;

        public AdminController(CouchDbService couch)
        {
            _couch = couch;
        }

       
        [HttpGet("pending-users")]
        public async Task<IActionResult> GetPendingUsers()
        {
            var users = await _couch.GetAllUsersAsync();
            return Ok(users.Where(u => !u.IsApproved));
        }

     
        [HttpPost("approve")]
        public async Task<IActionResult> Approve([FromBody] ApproveRequest request)
        {
            if (string.IsNullOrEmpty(request.Email))
                return BadRequest("Email is required");

            var user = await _couch.GetUserByEmailAsync(request.Email);
            if (user == null)
                return NotFound(new { message = "User not found" });

            user.IsApproved = true;

        
            user.Role = string.IsNullOrEmpty(request.Role)
                ? "user"
                : request.Role.ToLower();

            await _couch.UpdateUserAsync(user);

            return Ok(new
            {
                message = $"User approved as {user.Role}"
            });
        }
    }

   
    public class ApproveRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = "user";
    }
}
