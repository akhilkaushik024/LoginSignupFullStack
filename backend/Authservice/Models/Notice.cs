using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Authservice.Models
{
    public class Notice
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        public string Message { get; set; } = string.Empty;

        public string SenderRole { get; set; } = "Admin";

        public string SenderName { get; set; } = "Admin";

        public string TargetRole { get; set; } = "All";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
