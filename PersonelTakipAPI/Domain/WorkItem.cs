namespace PersonelTakipAPI.Domain
{
  
    public class WorkItem
    {
        public int Id { get; set; }
        public string Title { get; set; } = "";
        public string Description { get; set; } = "";
        public UnitType Unit { get; set; } // The unit this work item belongs to, e.g., Backend, Frontend, etc.
        public string? AssignedUserId { get; set; }
        public AppUser? AssignedUser { get; set; }
        public bool IsCompleted { get; set; }
        public DateTime? CompletedAt { get; set; } // tamamlandığı an
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;  

    }
}
