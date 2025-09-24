using System;

namespace PersonelTakipAPI.DTOs.Work
{
    public class WorkListItemDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;
        public int Unit { get; set; }
        public bool IsCompleted { get; set; }
        public DateTime? CompletedAt { get; set; }
        public string? AssignedUserId { get; set; }
        public string? AssignedUserFullName { get; set; }
        public string? AssignedUserEmail { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
