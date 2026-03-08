using AtsApi.Models;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace AtsApi.Services;

// Serviço que gera PDFs ATS-Friendly usando QuestPDF
// Template: fonte Calibri 11pt, sem colunas, texto preto, seções com linhas
public class PdfGeneratorService
{
    private readonly string _outputFolder;

    public PdfGeneratorService(IWebHostEnvironment env)
    {
        _outputFolder = Path.Combine(env.ContentRootPath, "generated-pdfs");
        Directory.CreateDirectory(_outputFolder);
    }

    // Gera o PDF no disco e retorna o nome do arquivo
    public string GenerateResumePdf(StructuredResume resume)
    {
        var fileName = $"resume_{Guid.NewGuid():N}.pdf";
        var filePath = Path.Combine(_outputFolder, fileName);

        Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.MarginHorizontal(40);
                page.MarginVertical(30);
                page.DefaultTextStyle(x => x.FontSize(11).FontColor(Colors.Black).FontFamily("Calibri", "Arial", "Helvetica"));

                page.Content().Column(col =>
                {
                    col.Spacing(8);

                    // ── Cabeçalho: Nome + Contato ──
                    col.Item().Text(resume.FullName).Bold().FontSize(18);

                    var contactParts = new List<string>();
                    if (!string.IsNullOrWhiteSpace(resume.Email)) contactParts.Add(resume.Email);
                    if (!string.IsNullOrWhiteSpace(resume.Phone)) contactParts.Add(resume.Phone);
                    if (!string.IsNullOrWhiteSpace(resume.Location)) contactParts.Add(resume.Location);
                    if (!string.IsNullOrWhiteSpace(resume.LinkedInUrl)) contactParts.Add(resume.LinkedInUrl);

                    if (contactParts.Count > 0)
                        col.Item().Text(string.Join("  |  ", contactParts)).FontSize(9);

                    // ── Resumo Profissional ──
                    if (!string.IsNullOrWhiteSpace(resume.ProfessionalSummary))
                    {
                        AddSectionTitle(col, "RESUMO PROFISSIONAL");
                        col.Item().Text(resume.ProfessionalSummary);
                    }

                    // ── Experiência Profissional ──
                    if (resume.Experiences.Count > 0)
                    {
                        AddSectionTitle(col, "EXPERIÊNCIA PROFISSIONAL");
                        foreach (var exp in resume.Experiences)
                        {
                            col.Item().Text(text =>
                            {
                                text.Span(exp.JobTitle).Bold();
                                text.Span($"  —  {exp.Company}");
                            });
                            col.Item().Text(exp.Period).FontSize(9).FontColor(Colors.Grey.Darken1);

                            foreach (var bullet in exp.BulletPoints)
                            {
                                col.Item().PaddingLeft(10).Text($"• {bullet}");
                            }

                            col.Item().PaddingBottom(4);
                        }
                    }

                    // ── Formação ──
                    if (resume.Education.Count > 0)
                    {
                        AddSectionTitle(col, "FORMAÇÃO");
                        foreach (var edu in resume.Education)
                        {
                            col.Item().Text(text =>
                            {
                                text.Span(edu.Degree).Bold();
                                text.Span($"  —  {edu.Institution}");
                            });
                            col.Item().Text(edu.Period).FontSize(9).FontColor(Colors.Grey.Darken1);
                        }
                    }

                    // ── Habilidades ──
                    if (resume.Skills.Count > 0)
                    {
                        AddSectionTitle(col, "HABILIDADES");
                        col.Item().Text(string.Join("  •  ", resume.Skills));
                    }

                    // ── Certificações ──
                    if (resume.Certifications.Count > 0)
                    {
                        AddSectionTitle(col, "CERTIFICAÇÕES");
                        foreach (var cert in resume.Certifications)
                            col.Item().Text($"• {cert}");
                    }

                    // ── Idiomas ──
                    if (resume.Languages.Count > 0)
                    {
                        AddSectionTitle(col, "IDIOMAS");
                        foreach (var lang in resume.Languages)
                            col.Item().Text($"• {lang}");
                    }
                });
            });
        }).GeneratePdf(filePath);

        return fileName;
    }

    // Adiciona título de seção com linha separadora
    private static void AddSectionTitle(ColumnDescriptor col, string title)
    {
        col.Item().PaddingTop(6).BorderBottom(1).BorderColor(Colors.Grey.Lighten1)
            .Text(title).Bold().FontSize(12);
    }
}
