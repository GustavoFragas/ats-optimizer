namespace AtsApi.Models;

// Estrutura retornada pela IA no Prompt 2 (reescrita do currículo)
// QuestPDF usa esses dados para montar o PDF ATS-friendly
public class StructuredResume
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string LinkedInUrl { get; set; } = string.Empty;
    public string ProfessionalSummary { get; set; } = string.Empty;
    public List<ExperienceEntry> Experiences { get; set; } = [];
    public List<EducationEntry> Education { get; set; } = [];
    public List<string> Skills { get; set; } = [];
    public List<string> Certifications { get; set; } = [];
    public List<string> Languages { get; set; } = [];
}

public class ExperienceEntry
{
    public string JobTitle { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public string Period { get; set; } = string.Empty;
    public List<string> BulletPoints { get; set; } = [];
}

public class EducationEntry
{
    public string Degree { get; set; } = string.Empty;
    public string Institution { get; set; } = string.Empty;
    public string Period { get; set; } = string.Empty;
}
