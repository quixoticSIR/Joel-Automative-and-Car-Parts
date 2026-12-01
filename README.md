# Uncle Joel Car Parts

Extract the ZIP before starting. Use the .NET 10 SDK and Node.js 22.12 or later.

For a new database, set the environment variables `CARPARTS_ADMIN_PASSWORD` and `CARPARTS_SALES_PASSWORD` to passwords you choose. Sign in with `admin` or `sales` and the corresponding password. Set `Jwt__Key` to a private random signing key for sessions that should survive API restarts.

In one terminal, start the API from the project folder.

```sh
cd backend/CarParts.API
dotnet run --launch-profile http
```

In a second terminal, start the web app from the project folder.

```sh
cd frontend/carparts-web
npm ci
npm run dev
```

Open the local address printed by Vite. The API uses the included SQLite database.

## Receipts

Open **POS**, add the parts, choose a payment method and select **Checkout & pay**. The paid receipt opens automatically. Select **Print receipt** to print it or save a PDF through the browser. **New sale** starts an empty cart. To reprint a previous paid receipt, open **Invoices**, search for the sale or invoice number and select **View receipt**.

## Checkout regression check

From the project folder, run the following command. It exercises checkout, rollback, retries, partial payments and returns in an in-memory SQLite database.

```sh
dotnet run --project checks/Checkout
```
