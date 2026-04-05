using System;
using System.ComponentModel.DataAnnotations;

namespace Authservice.Models
{
    public class NoticeMessage
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public string Message { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
