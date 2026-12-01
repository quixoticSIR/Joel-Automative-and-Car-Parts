using System.Security.Claims;
using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PartsController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PartDto>>> Search([FromQuery] PartSearchRequest request) =>
        Ok(await service.SearchPartsAsync(request));

    [HttpGet("{id}")]
    public async Task<ActionResult<PartDto>> GetById(int id)
    {
        var result = await service.GetPartAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<PartDto>> Create([FromBody] CreatePartRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.CreatePartAsync(request, userId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<PartDto>> Update(int id, [FromBody] UpdatePartRequest request)
    {
        try
        {
            var result = await service.UpdatePartAsync(id, request, int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StockMovementsController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<StockMovementDto>>> GetAll([FromQuery] int? partId) =>
        Ok(await service.GetStockMovementsAsync(partId));

    [HttpPost("adjustment")]
    public async Task<ActionResult<StockMovementDto>> CreateAdjustment([FromBody] CreateStockAdjustmentRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.CreateAdjustmentAsync(request, userId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
