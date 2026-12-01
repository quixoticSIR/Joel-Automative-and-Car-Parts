using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LocationsController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<LocationDto>>> GetAll() =>
        Ok(await service.GetLocationsAsync());

    [HttpPost]
    public async Task<ActionResult<LocationDto>> Create([FromBody] CreateLocationRequest request) =>
        Ok(await service.CreateLocationAsync(request));

    [HttpPut("{id}")]
    public async Task<ActionResult<LocationDto>> Update(int id, [FromBody] UpdateLocationRequest request)
    {
        var result = await service.UpdateLocationAsync(id, request);
        return result is null ? NotFound() : Ok(result);
    }
}
