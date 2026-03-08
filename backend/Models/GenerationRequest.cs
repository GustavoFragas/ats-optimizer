namespace AtsApi.Models;

// Enviado pelo front no endpoint POST /api/generate
// Contém as respostas STAR do usuário + dados da análise anterior
public class GenerationRequest
{
    public List<UserAnswer> UserAnswers { get; set; } = [];
    public string OriginalResumeText { get; set; } = string.Empty;
    public string JobDescription { get; set; } = string.Empty;
    public List<string> CompanyValues { get; set; } = [];
}

// Cada resposta STAR para uma skill que faltava
public class UserAnswer
{
    public string Skill { get; set; } = string.Empty;
    public string StarResponse { get; set; } = string.Empty;
}
