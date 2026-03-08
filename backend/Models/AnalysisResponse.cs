namespace AtsApi.Models;

// Retornado pelo endpoint POST /api/analyze
// Contém as lacunas encontradas entre o currículo e a vaga
public class AnalysisResponse
{
    public List<string> MissingSkills { get; set; } = [];
    public List<string> ResumeGaps { get; set; } = [];
    public List<string> LinkedInGaps { get; set; } = [];
    public List<string> CompanyValues { get; set; } = [];

    // Novos campos de análise avançada
    public string AtsRedFlagsAnalysis { get; set; } = string.Empty;
    public string JobToxicityCheck { get; set; } = string.Empty;
    public string SeniorityRealityCheck { get; set; } = string.Empty;

    // Textos extraídos dos PDFs — usados pelo frontend para enviar ao /api/generate
    public string ResumeText { get; set; } = string.Empty;
    public string LinkedInText { get; set; } = string.Empty;
    public string JobDescription { get; set; } = string.Empty;
}
