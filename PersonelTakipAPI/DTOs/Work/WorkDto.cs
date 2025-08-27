using System;
using PersonelTakipAPI.Domain;

namespace PersonelTakipAPI.DTOs.Work;

public sealed record WorkDto(int Id, string Title, bool IsCompleted, DateTime CreatedAt, string? AssignedUserId, PersonelTakipAPI.Domain.UnitType Unit);        
