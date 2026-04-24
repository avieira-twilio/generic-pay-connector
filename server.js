require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

const CONNECTOR_NAME = process.env.CONNECTOR_NAME || 'MyConnector_Demo';
const ORG_NAME = process.env.ORG_NAME || 'your organization';

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// Endpoint 1: Voice entry point — returns TwiML with <Pay> verb
app.post('/voice-entry', (req, res) => {
  res.set('Content-Type', 'text/xml');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Pay paymentConnector="${CONNECTOR_NAME}" action="/pay-status">
    <Prompt for="payment-card-number"><Say>Please enter your 16 digit card number followed by the pound sign.</Say></Prompt>
    <Prompt for="expiration-date"><Say>Please enter the expiration date, 2 digits for the month and 2 digits for the year.</Say></Prompt>
  </Pay>
</Response>`);
});

// Endpoint 2: Generic Pay Connector webhook — receives card data from Twilio
app.post('/pay-webhook', (req, res) => {
  console.log('\n========== TWILIO PAY CONNECTOR PAYLOAD ==========');
  console.log(JSON.stringify(req.body, null, 2));

  console.log('\n>>> Card data received over HTTPS by the connector endpoint.');
  console.log('>>> In production: call your payment processor here, then return Success.');
  console.log('>>> The customer\'s on-prem network never sees this data.');
  console.log('===================================================\n');

  // In production: take the card data, call your payment processor (e.g. Stripe),
  // process the charge, then return "Success" to Twilio.
  res.json({
    Result: 'Success',
    Reference: 'DEMO_REF_12345'
  });
});

// Endpoint 3: Pay status — TwiML response after <Pay> completes
app.post('/pay-status', (req, res) => {
  console.log('\n========== PAY STATUS CALLBACK ==========');
  console.log(JSON.stringify(req.body, null, 2));
  console.log('=========================================\n');

  const result = req.body.Result || '';
  const succeeded = result.toLowerCase() === 'success';

  res.set('Content-Type', 'text/xml');

  if (succeeded) {
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>Thank you for your donation to ${ORG_NAME}. Your payment has been processed successfully. Have a great day!</Say>
  <Hangup/>
</Response>`);
  } else {
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>We were unable to process your payment. Please try again or contact us for assistance. Goodbye.</Say>
  <Hangup/>
</Response>`);
  }
});

app.listen(PORT, () => {
  console.log(`Generic Pay Connector server running on port ${PORT}`);
  console.log(`Endpoints ready:`);
  console.log(`  POST /voice-entry   — TwiML <Pay> entry point`);
  console.log(`  POST /pay-webhook   — Generic Connector destination`);
  console.log(`  POST /pay-status    — Post-payment TwiML handler`);
});
