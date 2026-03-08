using System.Threading.RateLimiting;
using AtsApi.Models;
using AtsApi.Services;
using Microsoft.AspNetCore.RateLimiting;
using QuestPDF.Infrastructure;

// QuestPDF: licença community (gratuita para projetos com receita < $1M)
QuestPDF.Settings.License = LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);

// ── Limite de upload: 5 MB ──
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 5 * 1024 * 1024;
});

// ── Injeção de Dependência ──
builder.Services.AddSingleton<PdfReaderService>();
builder.Services.AddSingleton<PdfGeneratorService>();
builder.Services.AddHttpClient<LlmService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(45);
});
builder.Services.AddHttpClient<CompanyScraperService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(5);
});

// ── Rate Limiting: 3 requests / 15 min por IP ──
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("api", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 3,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0
            }));
});

// CORS liberado para o front-end local (Vite roda na porta 5173)
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();
app.UseCors();
app.UseRateLimiter();

// Servir os PDFs gerados como arquivos estáticos
var pdfFolder = Path.Combine(app.Environment.ContentRootPath, "generated-pdfs");
Directory.CreateDirectory(pdfFolder);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(pdfFolder),
    RequestPath = "/pdfs"
});

// ══════════════════════════════════════════════════════════════
// POST /api/analyze
// Recebe: 2 PDFs (currículo + LinkedIn) + texto da vaga + URL empresa
// Retorna: AnalysisResponse com gaps e skills faltando
// ══════════════════════════════════════════════════════════════
app.MapPost("/api/analyze", async (
    HttpRequest request,
    PdfReaderService pdfReader,
    LlmService llm,
    CompanyScraperService scraper) =>
{
    var form = await request.ReadFormAsync();
    var resumeFile = form.Files.GetFile("resumeFile");
    var linkedInFile = form.Files.GetFile("linkedInFile");
    var jobDescription = form["jobDescription"].ToString();
    var companyUrl = form["companyUrl"].ToString();

    if (resumeFile is null || linkedInFile is null || string.IsNullOrWhiteSpace(jobDescription))
        return Results.BadRequest("Envie os 2 PDFs e a descrição da vaga.");

    // Trunca a descrição da vaga a 10.000 caracteres para proteger o contexto da IA
    if (jobDescription.Length > 10_000)
        jobDescription = jobDescription[..10_000];

    // Extrai texto dos PDFs (com validação de magic number)
    using var resumeStream = resumeFile.OpenReadStream();
    var resumeText = pdfReader.ExtractTextFromPdf(resumeStream);

    using var linkedInStream = linkedInFile.OpenReadStream();
    var linkedInText = pdfReader.ExtractTextFromPdf(linkedInStream);

    // Prompt 1: Análise de Gaps via IA
    var analysis = await llm.AnalyzeGapsAsync(resumeText, linkedInText, jobDescription);

    // Se a URL da empresa foi fornecida, extrai os valores culturais
    if (!string.IsNullOrWhiteSpace(companyUrl))
    {
        var values = await scraper.ExtractCompanyValuesAsync(companyUrl);
        analysis.CompanyValues = values;
    }

    // Inclui os textos extraídos para que o frontend possa reenviar ao /api/generate
    analysis.ResumeText = resumeText;
    analysis.LinkedInText = linkedInText;
    analysis.JobDescription = jobDescription;

    return Results.Ok(analysis);
})
.DisableAntiforgery()
.RequireRateLimiting("api");

// ══════════════════════════════════════════════════════════════
// POST /api/generate
// Recebe: respostas STAR + currículo original + valores empresa
// Retorna: GenerationResponse com carta Gupy + URL do PDF
// ══════════════════════════════════════════════════════════════
app.MapPost("/api/generate", async (
    GenerationRequest request,
    LlmService llm,
    PdfGeneratorService pdfGen) =>
{
    // Prompt 2: Reescrita do currículo + Carta Gupy via IA
    var result = await llm.RewriteResumeAsync(
        request.OriginalResumeText,
        request.JobDescription,
        request.CompanyValues,
        request.UserAnswers);

    // Gera o PDF ATS-Friendly com QuestPDF
    var pdfFileName = pdfGen.GenerateResumePdf(result.Resume);

    return Results.Ok(new GenerationResponse
    {
        GupyCoverLetter = result.GupyCoverLetter,
        OptimizedResumePdfUrl = $"/pdfs/{pdfFileName}",
        LinkedInColdMessage = result.LinkedInColdMessage,
        MicroProjects = result.MicroProjects
    });
})
.RequireRateLimiting("api");

// ══════════════════════════════════════════════════════════════
// GET /api/health — Verificação de saúde da API
// ══════════════════════════════════════════════════════════════
app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }));

app.Run();
