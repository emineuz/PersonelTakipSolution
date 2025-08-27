namespace PersonelTakipAPI.DTOs.Users
{
    public class UserListItemDto
    {
        public string Id { get; set; } = default!;     // IdentityUser key’i string
        public string Email { get; set; } = default!;
        public string FullName { get; set; } = default!;
        public string? Unit { get; set; }
        public bool IsActive { get; set; }
        public string Role { get; set; } = default!;
    }
}

