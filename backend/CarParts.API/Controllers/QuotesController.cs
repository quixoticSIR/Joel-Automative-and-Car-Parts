using System.Security.Claims;
using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class QuotesController(SalesService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<QuoteDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetQuotesAsync(search));

    [HttpPost]
    public async Task<ActionResult<QuoteDto>> Create([FromBody] CreateQuoteRequest request)
    {
        try
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            return Ok(await service.CreateQuoteAsync(request, userId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id:int}/checkout")]
    public async Task<ActionResult<InvoiceDto>> Checkout(int id, [FromBody] ConvertQuoteRequest request)
    {
        try
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            return Ok(await service.ConvertQuoteToSaleAsync(id, request, userId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<QuoteDto>> Cancel(int id)
    {
        try
        {
            var result = await service.CancelQuoteAsync(id);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
