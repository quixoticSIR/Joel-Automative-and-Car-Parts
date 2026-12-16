using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CarsController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<CarInventoryDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetCarsAsync(search));

    [HttpPost]
    public async Task<ActionResult<CarInventoryDto>> Create([FromBody] CreateCarRequest request)
    {
        try
        {
            return Ok(await service.CreateCarAsync(request));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<CarInventoryDto>> Update(int id, [FromBody] UpdateCarRequest request)
    {
        try
        {
            var result = await service.UpdateCarAsync(id, request);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
