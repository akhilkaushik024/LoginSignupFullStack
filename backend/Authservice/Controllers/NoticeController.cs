using Authservice.Data;
using Authservice.Models;
using Authservice.Hubs;
using Authservice.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace Authservice.Controllers
{
    [ApiController]
    [Route("api/notice")]
    [Authorize]
    public class NoticeController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<NoticeHub> _hub;
        private readonly AesService _aes;

        public NoticeController(
            AppDbContext context,
            IHubContext<NoticeHub> hub,
            AesService aes)
        {
            _context = context;
            _hub = hub;
            _aes = aes;
        }



       

        private string GetFirstNameFromEmail(string email)
        {
            if (string.IsNullOrEmpty(email))
                return "User";

            var name = email.Split('@')[0];

            return char.ToUpper(name[0]) + name.Substring(1);
        }



        

        [Authorize(Roles = "admin")]
        [HttpPost("publish")]
        public async Task<IActionResult> Publish(
            [FromBody] PublishNoticeRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Message))
                return BadRequest("Message is empty");


            var role =
                User.FindFirst(ClaimTypes.Role)?.Value ?? "admin";

            var email =
                User.FindFirst(ClaimTypes.Email)?.Value ?? "admin@test.com";


            var senderName = GetFirstNameFromEmail(email);


            var encrypted = _aes.Encrypt(request.Message);

            var notice = new Notice
            {
                Message = encrypted,
                SenderRole = role,
                SenderName = senderName,
                TargetRole = request.TargetRole,
                CreatedAt = DateTime.UtcNow
            };

            _context.Notices.Add(notice);
            await _context.SaveChangesAsync();


        
            await _hub.Clients.All.SendAsync("AnalyticsUpdated");


            var outgoing = new
            {
                notice.Id,
                Message = request.Message,
                notice.SenderRole,
                notice.SenderName,
                notice.TargetRole,
                notice.CreatedAt
            };

            await _hub.Clients.All
                .SendAsync("ReceiveNotice", outgoing);

            return Ok(outgoing);
        }



       

        [Authorize(Roles = "user")]
        [HttpPost("send-to-admin")]
        public async Task<IActionResult> SendToAdmin(
            [FromBody] SendToAdminRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Message))
                return BadRequest("Message empty");


            var role =
                User.FindFirst(ClaimTypes.Role)?.Value ?? "user";

            var email =
                User.FindFirst(ClaimTypes.Email)?.Value ?? "user@test.com";


            var senderName = GetFirstNameFromEmail(email);


            var encrypted = _aes.Encrypt(request.Message);

            var notice = new Notice
            {
                Message = encrypted,
                SenderRole = role,
                SenderName = senderName,
                TargetRole = "Admin",
                CreatedAt = DateTime.UtcNow
            };

            _context.Notices.Add(notice);
            await _context.SaveChangesAsync();


           
            await _hub.Clients.All.SendAsync("AnalyticsUpdated");


            var outgoing = new
            {
                notice.Id,
                Message = request.Message,
                notice.SenderRole,
                notice.SenderName,
                notice.TargetRole,
                notice.CreatedAt
            };

            await _hub.Clients.All
                .SendAsync("ReceiveNotice", outgoing);

            return Ok(outgoing);
        }



      

        [HttpGet("latest")]
        public async Task<IActionResult> Latest()
        {
            var role =
                User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(role))
                return Unauthorized("Role missing");

            role = role.ToLower();

            IQueryable<Notice> query = _context.Notices;

            if (role == "user")
            {
                query = query.Where(n =>
                    n.TargetRole == "All" ||
                    n.TargetRole == "User");
            }
            else if (role == "admin")
            {
                query = query.Where(n =>
                    n.TargetRole == "All" ||
                    n.TargetRole == "Admin");
            }

            var notices = await query
                .OrderByDescending(n => n.CreatedAt)
                .Take(50)
                .ToListAsync();

            var decrypted = notices.Select(n => new
            {
                n.Id,
                Message = _aes.SafeDecrypt(n.Message),
                n.SenderRole,
                n.SenderName,
                n.TargetRole, 
                n.CreatedAt
            });

            return Ok(decrypted);
        }
    }



    public class PublishNoticeRequest
    {
        public string Message { get; set; } = string.Empty;
        public string TargetRole { get; set; } = "All";
    }

    public class SendToAdminRequest
    {
        public string Message { get; set; } = string.Empty;
    }
}
