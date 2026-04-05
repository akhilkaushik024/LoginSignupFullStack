namespace Authservice.Models
{
    public class RefreshSession
    {
        public int Id { get; set; }

        public string UserEmail { get; set; } = string.Empty;

        public string RefreshToken { get; set; } = string.Empty;

        public string SessionId { get; set; } = string.Empty;

        public DateTime ExpiresAt { get; set; }
    }
}