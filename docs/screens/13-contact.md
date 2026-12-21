# 13. Contact

**Job:** one way to reach a person, with a stated reply time, plus shortcuts for the common reasons people write.

**URL:** `/contact`. Prebuilt. Linked from the footer and the FAQ ("Email support").

The spec says email support comes first; live chat is "later". So this page is an email address and a short form that sends an email, nothing more.

## Content, top to bottom

1. **Top**: eyebrow "CONTACT", H1 "Ask us anything.", sub-line "A person replies within one working day." (The landing FAQ already promises this, so it must be staffed.)
2. **Quick answers first** (three link cards, so people don't need to write):
   - "Found a mistake in a question?" → "Use Report on the question. It goes straight to the person who checks it." (links to `/method#steps`)
   - "Want a refund?" → `/refunds`
   - "Is this official?" → "No. We're independent." (links to `/method`)
3. **Email**: the support address as a `mailto:` link with a "Copy" button ("Copied").
4. **Form** (white card, max width 640 px):
   - **Topic** (native select): "A question or answer", "My account", "Payment or receipt", "Refund", "Something else".
   - **Your email** (`type="email"`, required, `autocomplete="email"`).
   - **Message** (textarea, required, 20–2000 characters, live count "120 / 2000").
   - **Reference code** (optional, shown only for "A question or answer": "#B2C-0142").
   - Button: **"Send message"** (mint).
   - Under the button: "We use your email only to reply." Link to Privacy.
5. **Sent state**: the form is replaced by "Sent. We'll reply to a***@gmail.com within one working day." and "Send another".

## Validation and limits

| Case | Message |
|---|---|
| Email missing or invalid | "Enter an email we can reply to." |
| Message under 20 characters | "Tell us a little more (20 characters or more)." |
| Over 2000 | The count turns tangerine; button disabled with "Shorten your message to send it." |
| Too many sends | "You've sent several messages. We'll reply to those first." (5 per hour per device, proposal) |
| Server failed | "Couldn't send. Email us at [address] instead." The typed message stays in the box |

Spam protection: a hidden honeypot field and server-side rate limit. No CAPTCHA unless spam becomes a real problem.

## Never

- No chatbot pretending to be a person.
- No promise of a faster reply than we can keep.
