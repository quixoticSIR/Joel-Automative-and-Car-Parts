using System.Security.Claims;
using CarParts.Application.DTOs;
using CarParts.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarParts.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SalesController(SalesService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<SaleDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetSalesAsync(search));

    [HttpGet("{id}")]
    public async Task<ActionResult<SaleDto>> GetById(int id)
    {
        var result = await service.GetSaleAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<SaleDto>> Create([FromBody] CreateSaleRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.CreateSaleAsync(request, userId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("checkout/{attemptId:guid}")]
    public async Task<ActionResult<InvoiceDto>> Checkout(Guid attemptId, [FromBody] CreateSaleRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.CheckoutAsync(request, userId, attemptId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id}/cancel")]
    public async Task<ActionResult<SaleDto>> Cancel(int id)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var result = await service.CancelSaleAsync(id, userId);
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
public class InvoicesController(SalesService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<InvoiceDto>>> GetAll([FromQuery] string? search) =>
        Ok(await service.GetInvoicesAsync(search));

    [HttpGet("{id}")]
    public async Task<ActionResult<InvoiceDto>> GetById(int id)
    {
        var result = await service.GetInvoiceAsync(id);
        return result is null ? NotFound() : Ok(result);
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController(SalesService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PaymentDto>>> GetAll() =>
        Ok(await service.GetPaymentsAsync());

    [HttpPost]
    public async Task<ActionResult<PaymentDto>> Create([FromBody] CreatePaymentRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.RecordPaymentAsync(request, userId));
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
public class ReturnsController(SalesService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ReturnDto>>> GetAll() =>
        Ok(await service.GetReturnsAsync());

    [HttpPost]
    public async Task<ActionResult<ReturnDto>> Create([FromBody] CreateReturnRequest request)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            return Ok(await service.ProcessReturnAsync(request, userId));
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
public class DashboardController(DashboardService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get() =>
        Ok(await service.GetDashboardAsync());
}
