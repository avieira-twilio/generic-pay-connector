# Twilio Generic Pay Connector — Proof of Concept

A Node.js/Express server that acts as a **Payment Gateway Proxy** for Twilio's `<Pay>` verb using a Generic Pay Connector. Demonstrates how this architecture removes a customer's on-premise network from PCI scope.

---

## Security Narrative: How the Customer's Network Stays Out of PCI Scope

```
Caller's Phone
      │  (DTMF card digits — encrypted inside Twilio's voice network)
      ▼
Twilio Voice Infrastructure  ◄──── Cardholder Data NEVER leaves Twilio
      │  (forwards card data via Generic Connector HTTPS POST)
      ▼
Your Connector Server (/pay-webhook)  ◄──── Receives card data over HTTPS, calls processor
      │  (charges card via payment processor, e.g. Stripe)
      ▼
Payment Processor (Stripe / Braintree / etc.)
```

**Key points:**

1. **Twilio captures card digits** via encrypted DTMF — the customer's server never sees them in-band.
2. **Card data is POSTed over HTTPS** to your connector endpoint. The customer's on-prem PBX and LAN are never in the data path.
3. **PCI scope is dramatically reduced.** The customer does not store, process, or transmit Cardholder Data (CHD) through their local infrastructure. They typically qualify for SAQ A or SAQ A-EP rather than SAQ D.
4. **The `paymentConnector` attribute** in TwiML must exactly match the connector name registered in the Twilio Console.

---

## Project Structure

```
generic-pay-connector/
├── server.js        — Express server with all three endpoints
├── package.json
├── .env             — Local config (gitignored)
├── .env.example     — Template for .env
├── presentation.html — Interactive demo presentation
└── README.md
```

---

## Setup & Installation

**Prerequisites:** Node.js v18+ and npm.

```bash
# 1. Install dependencies
npm install

# 2. Copy and configure environment
cp .env.example .env
# Edit .env — set CONNECTOR_NAME to match your Pay Connector name in Twilio Console
```

### Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `CONNECTOR_NAME` | Must match the connector name in Twilio Console | `MyConnector_Demo` |
| `ORG_NAME` | Organization name spoken in the confirmation message | `your organization` |

---

## Running the Server

```bash
npm start
```

You should see:
```
Generic Pay Connector server running on port 3000
Endpoints ready:
  POST /voice-entry   — TwiML <Pay> entry point
  POST /pay-webhook   — Generic Connector destination
  POST /pay-status    — Post-payment TwiML handler
```

---

## Exposing with ngrok

Twilio needs a publicly accessible URL to reach your local server.

```bash
ngrok http 3000
```

Copy the `https://` forwarding URL (e.g. `https://abc123.ngrok.io`).

---

## Twilio Console Configuration

You will need a **PCI-mode enabled subaccount** with the Generic Pay Connector feature active.

### 1. Phone Number — Voice URL
- Go to **Phone Numbers → Manage → Active Numbers**
- Select your number
- Under **Voice Configuration → A Call Comes In**, set:
  - **Webhook**: `https://<ngrok-url>/voice-entry`
  - Method: `HTTP POST`

### 2. Generic Pay Connector
- Go to **Voice → Pay Connectors**
- Find the **Generic Pay Connector** tile and click **Install**
- Set the **Name** to match `CONNECTOR_NAME` in your `.env`
- Set the **Endpoint URL** to: `https://<ngrok-url>/pay-webhook`
- Save

> **Note:** Connectors default to TEST mode. Contact Twilio Support to move to LIVE mode for production use.

---

## Endpoints Reference

| Endpoint | Method | Description |
|---|---|---|
| `/voice-entry` | POST | Returns TwiML with `<Pay>` verb to capture card data |
| `/pay-webhook` | POST | Receives card data from Twilio; returns `{"Result":"Success"}` |
| `/pay-status` | POST | Handles post-payment TwiML; speaks confirmation or failure message |

---

## Important Notes

- The `"Result": "Success"` response from `/pay-webhook` is **case-sensitive**. Returning `"success"` (lowercase) causes Twilio to treat the payment as failed.
- In TEST mode, only Twilio's [test card numbers](https://www.twilio.com/docs/voice/twiml/pay/generic-pay-connector) work.
- In production, `/pay-webhook` should validate the `X-Twilio-Signature` header before processing.
- This server is a **mock** — in production, `/pay-webhook` would call your payment processor before returning success.
