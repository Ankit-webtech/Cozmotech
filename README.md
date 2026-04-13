# JWT Authentication + AI Q&A API

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` file in project root:
   ```env
   JWT_SECRET=your_super_secret_key_here
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxx
   OPENAI_API_KEY=sk-proj-xxxxxxxxxxxx
   OPENAI_MODEL=gpt-4.1-mini
   AI_PROVIDER=anthropic
   PORT=3000
   ```
3. Run server:
   ```bash
   npm start
   ```

## Endpoints

### `POST /auth/register`
Body:
```json
{
  "email": "intern@example.com",
  "password": "Pass1234"
}
```

### `POST /auth/login`
Body:
```json
{
  "email": "intern@example.com",
  "password": "Pass1234"
}
```
Response:
```json
{
  "token": "your_jwt_token"
}
```

### `POST /ask` (Protected)
Header:
```text
Authorization: Bearer <your_jwt_token>
```
Body:
```json
{
  "question": "What is the capital of India?"
}
```
Response shape:
```json
{
  "question": "What is the capital of India?",
  "answer": "New Delhi",
  "askedBy": "intern@example.com"
}
```

## AI Provider Notes
- Default provider is Anthropic (`AI_PROVIDER=anthropic`).
- If Anthropic returns low-credit error and `OPENAI_API_KEY` is present, API auto-falls back to OpenAI.
- To force OpenAI directly, set `AI_PROVIDER=openai`.
