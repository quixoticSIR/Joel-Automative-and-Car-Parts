using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class VehiclesController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<VehicleDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetVehiclesAsync(search));

    [HttpPost]
    public async Task<ActionResult<VehicleDto>> Create([FromBody] CreateVehicleRequest request) =>
        Ok(await service.CreateVehicleAsync(request));

    [HttpPut("{id}")]
    public async Task<ActionResult<VehicleDto>> Update(int id, [FromBody] UpdateVehicleRequest request)
    {
        var result = await service.UpdateVehicleAsync(id, request);
        return result is null ? NotFound() : Ok(result);
    }
}
