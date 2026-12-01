using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CustomersController(InventoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<CustomerDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetCustomersAsync(search));

    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create([FromBody] CreateCustomerRequest request) =>
        Ok(await service.CreateCustomerAsync(request));

    [HttpPut("{id}")]
    public async Task<ActionResult<CustomerDto>> Update(int id, [FromBody] UpdateCustomerRequest request)
    {
        var result = await service.UpdateCustomerAsync(id, request);
        return result is null ? NotFound() : Ok(result);
    }
}
