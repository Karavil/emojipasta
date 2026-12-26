(function () {
  "use strict";

  const r = (e, count, mine = false) => ({ e, count, mine });
  const say = (day, user, time, text, extra = {}) => ({ day, user, time, text, reactions: [], ...extra });
  const reply = (user, time, text, extra = {}) => ({ user, time, text, reactions: [], ...extra });

  const FRI = "Friday, December 18th";
  const SAT = "Saturday, December 19th";
  const MON = "Monday, December 21st";
  const TUE = "Tuesday, December 22nd";
  const YDA = "Yesterday";
  const NOW = "Today";

  const MESSAGES = { id: "messages", label: "Messages", icon: "messages" };
  const PINS = { id: "pins", label: "Pins", icon: "pin" };
  const FILES = { id: "files", label: "Files", icon: "files" };
  const canvas = (id, label, contentHtml) => ({ id, label, icon: "canvas", contentHtml });

  const initialsAvatar = (initials, color) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" fill="' +
        color +
        '"/><text x="36" y="46" text-anchor="middle" font-family="Lato,Helvetica,Arial,sans-serif" font-size="28" font-weight="700" fill="#fff">' +
        initials +
        "</text></svg>"
    );

  const POSTMORTEM_PDF = "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCA2MTIgNzkyXS9Db250ZW50cyA0IDAgUi9SZXNvdXJjZXM8PC9Gb250PDwvUiA1IDAgUi9CIDYgMCBSPj4+Pj4+CmVuZG9iago0IDAgb2JqCjw8L0xlbmd0aCA2NDA+PnN0cmVhbQpCVCAvQiAyMiBUZiA2NCA3MjAgVGQgKFBvc3Rtb3J0ZW06IGNoZWNrb3V0IG91dGFnZSwgRGVjZW1iZXIgMTgtMTkpIFRqIC9SIDEyIFRmIDAgLTM0IFRkIDE4IFRMIChBdXRob3I6IFByaXlhIFJhbWFuLiBTdGF0dXM6IHNpZ25lZCBvZmYuIER1cmF0aW9uOiA3IGhvdXJzIDQzIG1pbnV0ZXMuKSBUaiBUKiAoKSBUaiBUKiAoV2hhdCBoYXBwZW5lZCkgVGogVCogKEEgb25lLWxpbmUgY2hhbmdlIG1hZGUgdGhlIHJldHJ5IGxvb3AgcmV0cnkgaXRzZWxmLikgVGogVCogKFRoZSByb2xsYmFjayB1c2VkIHRoZSBzYW1lIHJldHJ5IGxvb3AuKSBUaiBUKiAoKSBUaiBUKiAoV2hhdCB3ZW50IHdlbGwpIFRqIFQqIChUaGUgbG9ncyB3ZXJlIHZlcnkgZGV0YWlsZWQuKSBUaiBUKiAoKSBUaiBUKiAoV2hhdCB3ZW50IGJhZGx5KSBUaiBUKiAoSXQgd2FzIGEgRnJpZGF5LikgVGogVCogKCkgVGogVCogKENvc3QpIFRqIFQqIChPbmUgZGVtby4pIFRqIFQqICgpIFRqIFQqIChBY3Rpb24gaXRlbXMpIFRqIFQqICgxLiBObyBkZXBsb3lzIG9uIEZyaWRheS4pIFRqIFQqICgyLiBXaGVuIFRvbSBzYXlzICJJdCBpcyBGcmlkYXkiLCBzdG9wIHR5cGluZy4pIFRqIFQqICgzLiBUZWFjaCB0aGUgcm9sbGJhY2sgdG8gZ2l2ZSB1cC4pIFRqIFQqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PC9UeXBlL0ZvbnQvU3VidHlwZS9UeXBlMS9CYXNlRm9udC9IZWx2ZXRpY2E+PgplbmRvYmoKNiAwIG9iago8PC9UeXBlL0ZvbnQvU3VidHlwZS9UeXBlMS9CYXNlRm9udC9IZWx2ZXRpY2EtQm9sZD4+CmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1NCAwMDAwMCBuIAowMDAwMDAwMTA1IDAwMDAwIG4gCjAwMDAwMDAyMjQgMDAwMDAgbiAKMDAwMDAwMDkxMiAwMDAwMCBuIAowMDAwMDAwOTc1IDAwMDAwIG4gCnRyYWlsZXI8PC9TaXplIDcvUm9vdCAxIDAgUj4+CnN0YXJ0eHJlZgoxMDQzCiUlRU9GCg==";
  const BUDGET_PDF = "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCA2MTIgNzkyXS9Db250ZW50cyA0IDAgUi9SZXNvdXJjZXM8PC9Gb250PDwvUiA1IDAgUi9CIDYgMCBSPj4+Pj4+CmVuZG9iago0IDAgb2JqCjw8L0xlbmd0aCA0OTc+PnN0cmVhbQpCVCAvQiAyMiBUZiA2NCA3MjAgVGQgKFE0IGJ1ZGdldDogMjAlIGxlc3MpIFRqIC9SIDEyIFRmIDAgLTM0IFRkIDE4IFRMIChPd25lcjogQ2xhaXJlIE1vcmVhdSwgVlAgRmluYW5jZSkgVGogVCogKCkgVGogVCogKFE0IHNwZW5kOiAkNU0gcGxhbm5lZCwgJDRNIGFwcHJvdmVkLikgVGogVCogKCkgVGogVCogKFdoYXQgY2hhbmdlcykgVGogVCogKFZlbmRvciBjb250cmFjdHMgdW5kZXIgJDUsMDAwIGFyZSBwYXVzZWQuKSBUaiBUKiAoVGhlIG9mZnNpdGUgaXMgYW4gb25zaXRlLikgVGogVCogKFRoZSBob2xpZGF5IHBhcnR5IGlzICQxMSBwZXIgcGVyc29uLikgVGogVCogKCkgVGogVCogKFdoYXQgZG9lcyBub3QgY2hhbmdlKSBUaiBUKiAoVGhlIHBsYW4uKSBUaiBUKiAoKSBUaiBUKiAoRnJlcXVlbnRseSBhc2tlZCBxdWVzdGlvbikgVGogVCogKFE6IFdlIGJlYXQgdGhlIHBsYW4uIFdoeSBhcmUgd2UgY3V0dGluZyBzcGVuZD8pIFRqIFQqIChBOiBZZXMuKSBUaiBUKiBFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwvVHlwZS9Gb250L1N1YnR5cGUvVHlwZTEvQmFzZUZvbnQvSGVsdmV0aWNhPj4KZW5kb2JqCjYgMCBvYmoKPDwvVHlwZS9Gb250L1N1YnR5cGUvVHlwZTEvQmFzZUZvbnQvSGVsdmV0aWNhLUJvbGQ+PgplbmRvYmoKeHJlZgowIDcKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDA5IDAwMDAwIG4gCjAwMDAwMDAwNTQgMDAwMDAgbiAKMDAwMDAwMDEwNSAwMDAwMCBuIAowMDAwMDAwMjI0IDAwMDAwIG4gCjAwMDAwMDA3NjkgMDAwMDAgbiAKMDAwMDAwMDgzMiAwMDAwMCBuIAp0cmFpbGVyPDwvU2l6ZSA3L1Jvb3QgMSAwIFI+PgpzdGFydHhyZWYKOTAwCiUlRU9GCg==";
  const FORECAST_ZIP = "data:application/zip;base64,UEsDBBQAAAAAAOCFl12QBplrrQAAAK0AAAAwAAAAcTQtYm9hcmQtZm9yZWNhc3QtdjktZmluYWwvZm9yZWNhc3QtdjktZmluYWwuY3N2bGluZSxwbGFuLGFjdHVhbCxub3RlcwpSZXZlbnVlLDkwMDAwMDAsMTAwMDAwMDAsCkNsb3VkIHNwZW5kLDEyNTAwMDAsMTAwMDAwMCwKbWlzYy1kby1ub3QtZGVsZXRlLDMxMDAsMzEwMCxEbyBub3QgYXNrCkRlc2NhbGluZyBjb250cmFjdCw4OSwwLFBhdXNlZCBNb25kYXkuIFNob3VsZCBiZSBmaW5lLgpQSwMEFAAAAAAA4IWXXc+BFQtGAAAARgAAACUAAABxNC1ib2FyZC1mb3JlY2FzdC12OS1maW5hbC9SRUFETUUudHh0VjkgaXMgdGhlIGZpbmFsIHZlcnNpb24uCklmIHlvdSBhcmUgcmVhZGluZyB2MTAsIGl0IGlzIHRoZSBzYW1lIGZpbGUuClBLAQIUAxQAAAAAAOCFl12QBplrrQAAAK0AAAAwAAAAAAAAAAAAAACAAQAAAABxNC1ib2FyZC1mb3JlY2FzdC12OS1maW5hbC9mb3JlY2FzdC12OS1maW5hbC5jc3ZQSwECFAMUAAAAAADghZddz4EVC0YAAABGAAAAJQAAAAAAAAAAAAAAgAH7AAAAcTQtYm9hcmQtZm9yZWNhc3QtdjktZmluYWwvUkVBRE1FLnR4dFBLBQYAAAAAAgACALEAAACEAQAAAAA=";
  const BRAND_FIG = "data:application/octet-stream;base64,VGhpcyBpcyBhIGJyYW5kIGZpbGUuIEl0IGlzIG5vdCBhIHBsYWNlIG9mIGhvbm9yLiBQbGVhc2UgZG8gbm90IG1ha2UgdGhlIGxvZ28gYmlnZ2VyLgotIEhhbm5haAo=";

  const users = {
    marcus: {
      name: "Marcus Bell", displayName: "Marcus", role: "Staff Eng", title: "Staff Engineer",
      avatar: "./avatars/marcus.webp", statusEmoji: "🧯", statusText: "Deploy freeze until January 4",
      presence: "active", tz: "America/New_York",
      bio: "Owns the deploy pipeline, the runbook, and most of the apologies. Did not install the font. May have reviewed the pull request."
    },
    david: {
      name: "David Chen", displayName: "David", role: "COO", title: "Chief Operating Officer",
      avatar: "./avatars/david.webp", statusEmoji: "📅", statusText: "In a meeting",
      presence: "active", tz: "America/New_York", isVip: true,
      bio: "Noted. Thanks."
    },
    tom: {
      name: "Tom Okafor", displayName: "Tom", role: "Staff Infra", title: "Staff Infrastructure Engineer",
      avatar: "./avatars/tom.webp", statusEmoji: "🫘", statusText: "Guarding the beans",
      presence: "active", tz: "America/Chicago",
      bio: "Has kept the servers up for nine years by telling people no. Buys single-origin espresso beans. Drinks almost none of them."
    },
    priya: {
      name: "Priya Raman", displayName: "Priya", role: "Backend Lead", title: "Backend Engineering Lead",
      avatar: "./avatars/priya.webp", statusEmoji: "🧘", statusText: "Not deploying",
      presence: "active", tz: "America/New_York",
      bio: "Leads backend. Best known for one line of code."
    },
    lena: {
      name: "Lena Fischer", displayName: "Lena", role: "Platform", title: "Senior Platform Engineer",
      avatar: "./avatars/lena.webp", statusEmoji: "🔬", statusText: "Reading a font",
      presence: "active", tz: "Europe/Berlin",
      bio: "Platform engineer. Will answer the exact question you asked."
    },
    samir: {
      name: "Samir Patel", displayName: "Samir", role: "SRE", title: "Site Reliability Engineer",
      avatar: "./avatars/samir.webp", statusEmoji: "📟", statusText: "On call",
      presence: "active", tz: "America/New_York",
      bio: "Incident Commander for production and the 4th-floor kitchen. Keeps a runbook for everything."
    },
    claire: {
      name: "Claire Moreau", displayName: "Claire", role: "VP Finance", title: "VP Finance",
      avatar: "./avatars/claire.webp", statusEmoji: "🧾", statusText: "Reading your receipts",
      presence: "active", tz: "America/New_York",
      bio: "Finds the line item. Asks what it does. Cuts it anyway."
    },
    dana: {
      name: "Dana Whitfield", displayName: "Dana", role: "People Ops", title: "Head of People Ops",
      avatar: "./avatars/dana.webp", statusEmoji: "🌻", statusText: "My door is open. It is also glass.",
      presence: "active", tz: "America/New_York",
      bio: "Here to listen. Also required to document."
    },
    hannah: {
      name: "Hannah Brooks", displayName: "Hannah", role: "Design Lead", title: "Product Design Lead",
      avatar: "./avatars/hannah.webp", statusEmoji: "📐", statusText: "Fixing the spacing",
      presence: "active", tz: "America/Los_Angeles",
      bio: "Leads design. Can see the one pixel. Cannot stop seeing the one pixel."
    },
    nadia: {
      name: "Nadia Al-Mansoor", displayName: "Nadia", role: "Product", title: "Senior Product Manager",
      avatar: "./avatars/nadia.webp", statusEmoji: "🙋", statusText: "Quick question",
      presence: "active", tz: "America/New_York",
      bio: "Has a quick question. It has four parts."
    },
    alp: {
      name: "Alp Karavil", displayName: "Alp", role: "Co-founder", title: "Co-founder, Goblins",
      avatar: "./avatars/alp.webp", statusEmoji: "🧮", statusText: "Building Goblins for Parents",
      presence: "active", tz: "America/Toronto", orgBadge: "Goblins",
      bio: "Built this neural font and co-founded Goblins. Building AI math tutoring for students and families at goblins.com/parents."
    },
    kyle: {
      name: "Kyle Renner", displayName: "Kyle", role: "Account Executive", title: "Account Executive, CloudScale",
      avatar: initialsAvatar("KR", "#1264a3"), statusEmoji: "🎯", statusText: "Circling back",
      presence: "active", tz: "America/Denver", orgBadge: "CloudScale",
      bio: "Helping teams scale their cloud. Following up on his follow-up."
    },
    elena: {
      name: "Elena Marchetti", displayName: "Elena", role: "Lead Auditor", title: "Lead Auditor, AuditGrid",
      avatar: initialsAvatar("EM", "#2b6e4f"), statusEmoji: "🗂️", statusText: "Collecting evidence",
      presence: "away", tz: "Europe/Rome", orgBadge: "AuditGrid",
      bio: "Runs the annual security audit. Everything in this chat is evidence item 15."
    },
    slackbot: {
      name: "Slackbot", displayName: "Slackbot", role: "App", title: "Workspace assistant",
      avatar: "bot:slackbot", statusEmoji: "", statusText: "", presence: "bot", tz: "UTC", isBot: true,
      bio: "Answers simple questions and sets reminders. If you want the font, just ask."
    },
    emojipasta: {
      name: "Emojipasta", displayName: "Emojipasta", role: "App", title: "Tone reader",
      avatar: "bot:emojipasta", statusEmoji: "", statusText: "", presence: "bot", tz: "UTC", isBot: true,
      bio: "Reads what you wrote. Shows what you meant."
    },
    sentry: {
      name: "Sentry", displayName: "Sentry", role: "App", title: "Error monitoring",
      avatar: "bot:sentry", statusEmoji: "", statusText: "", presence: "bot", tz: "UTC", isBot: true,
      bio: "Reports errors in production, and one kitchen appliance."
    },
    linear: {
      name: "Linear", displayName: "Linear", role: "App", title: "Issue tracking",
      avatar: "bot:linear", statusEmoji: "", statusText: "", presence: "bot", tz: "UTC", isBot: true,
      bio: "Remembers every ticket. Judges none of them out loud."
    }
  };

  const STANDUP_NORMS =
    "<h1>Standup Norms</h1>" +
    "<p>Owner: Marcus Bell. Last edited by Tom Okafor, who added rule 6.</p>" +
    "<h2>The rules</h2>" +
    "<ol>" +
    "<li>Three lines: what you shipped, what is next, what is blocked.</li>" +
    "<li>A line is one sentence. A paragraph with no line breaks is not one line.</li>" +
    "<li>Blocked means you need another person to act. It is not a mood.</li>" +
    "<li>No Friday deploys. This was rule 9 until December 18.</li>" +
    "<li>A quick question that needs a diagram is a meeting.</li>" +
    "<li>Do not explain the outage in standup if you are the outage.</li>" +
    "</ol>" +
    "<h2>Phrase guide</h2>" +
    "<table><thead><tr><th>They wrote</th><th>They mean</th></tr></thead><tbody>" +
    "<tr><td>Almost done</td><td>Opened the file</td></tr>" +
    "<tr><td>Small change</td><td>Please see December 18</td></tr>" +
    "<tr><td>Should be fine</td><td>Has not checked</td></tr>" +
    "<tr><td>Quick question</td><td>Cancel your afternoon</td></tr>" +
    "<tr><td>Sounds good</td><td>Does not sound good</td></tr>" +
    "<tr><td>Noted. Thanks.</td><td>Research is ongoing</td></tr>" +
    "</tbody></table>";

  const DEPLOY_RUNBOOK =
    "<h1>Deploy Runbook</h1>" +
    "<blockquote>Deploy freeze: December 21 to January 4. Exceptions go in the log below, where everyone can read them.</blockquote>" +
    "<h2>Before you push</h2>" +
    "<ol>" +
    "<li>Check the calendar. If it says Friday, close the laptop.</li>" +
    "<li>Read the diff again. If it is one line, read it three times.</li>" +
    "<li>Find a reviewer who is awake.</li>" +
    "<li>Tell Nadia. She is always in a live demo.</li>" +
    "</ol>" +
    "<h2>Rolling back</h2>" +
    "<ol>" +
    "<li>Say \"rolling back\" in #prod-deploys. Do not say why yet.</li>" +
    "<li>Run the rollback.</li>" +
    "<li>Check that the rollback is not also retrying. This step is new.</li>" +
    "<li>Wait for the metrics to settle. Do not refresh. They can tell.</li>" +
    "</ol>" +
    "<h2>Freeze exception log</h2>" +
    "<table><thead><tr><th>Who</th><th>Reason</th><th>Decision</th></tr></thead><tbody>" +
    "<tr><td>Nadia</td><td>It is a very small flag</td><td>No</td></tr>" +
    "<tr><td>Nadia</td><td>The flag got smaller</td><td>No</td></tr>" +
    "<tr><td>Priya</td><td>Wants to undo the undo</td><td>No, with sympathy</td></tr>" +
    "<tr><td>Samir</td><td>Coffee machine firmware</td><td>Approved in 4 seconds</td></tr>" +
    "</tbody></table>";

  const BOARD_DECK =
    "<h1>Q4 Board Deck</h1>" +
    "<p>Owner: Claire Moreau. Status: final. Comments are off for slide 9.</p>" +
    "<h2>Headline numbers</h2>" +
    "<table><thead><tr><th>Metric</th><th>Plan</th><th>Actual</th></tr></thead><tbody>" +
    "<tr><td>Q3 revenue</td><td>$9M</td><td>$10M</td></tr>" +
    "<tr><td>Q4 spend</td><td>$5M</td><td>$4M</td></tr>" +
    "<tr><td>Uptime in December</td><td>Three nines</td><td>One nine and an apology</td></tr>" +
    "<tr><td>Uptime since we stopped shipping</td><td>Not planned</td><td>100%</td></tr>" +
    "</tbody></table>" +
    "<h2>Outline</h2>" +
    "<ol>" +
    "<li>We beat the plan.</li>" +
    "<li>How we beat the plan.</li>" +
    "<li>Why there is a new plan.</li>" +
    "<li>Q4 spend, now 20% smaller.</li>" +
    "<li>Risks: security, hiring, one line of code.</li>" +
    "<li>Hiring: two behind.</li>" +
    "<li>Customers who renewed.</li>" +
    "<li>Customers who are thinking about it.</li>" +
    "<li>This slide has one large number and no label. It is meant to look like that.</li>" +
    "<li>Questions, if there is time. There will not be time.</li>" +
    "</ol>";

  const COFFEE_INCIDENT =
    "<h1>INC-2026-12-24: Espresso machine, 4th floor</h1>" +
    "<p><strong>Severity:</strong> P0. <strong>Commander:</strong> Samir Patel. <strong>Comms:</strong> Dana Whitfield. <strong>Status:</strong> Resolved.</p>" +
    "<h2>Impact</h2>" +
    "<p>100% of espresso was unavailable for 3 hours 43 minutes. 61 employees were affected. 4 of them had to be spoken to gently.</p>" +
    "<h2>Timeline</h2>" +
    "<table><thead><tr><th>Time</th><th>Event</th></tr></thead><tbody>" +
    "<tr><td>6:41 AM</td><td>Last good shot. User: restricted.</td></tr>" +
    "<tr><td>8:02 AM</td><td>Samir declares a P0.</td></tr>" +
    "<tr><td>8:27 AM</td><td>Traffic fails over to the cafe across the street.</td></tr>" +
    "<tr><td>8:41 AM</td><td>Root cause found behind the back panel.</td></tr>" +
    "<tr><td>8:43 AM</td><td>Finance asks to move this to a thread.</td></tr>" +
    "<tr><td>8:52 AM</td><td>Finance approves $89.</td></tr>" +
    "<tr><td>10:24 AM</td><td>Pressure restored. First shot is smooth.</td></tr>" +
    "</tbody></table>" +
    "<h2>Root cause</h2>" +
    "<p>The boiler was due to be descaled on Monday. The contract that does the descaling was paused on Monday.</p>" +
    "<h2>Action items</h2>" +
    "<ul>" +
    "<li>Claire: add coffee to the list of things that are not a vendor contract.</li>" +
    "<li>Marcus: add the coffee machine to the status page (NOR-1224).</li>" +
    "<li>Tom: stop calling the 6:41 user a suspect in writing.</li>" +
    "<li>Everyone: this document is blameless. Please stop adding names to it.</li>" +
    "</ul>";

  const HIRING_PROCESS =
    "<h1>Hiring Process</h1>" +
    "<p>Shared by David Chen. We are two hires behind and four interview rounds ahead.</p>" +
    "<h2>Stages</h2>" +
    "<table><thead><tr><th>Stage</th><th>Owner</th><th>Question we ask</th></tr></thead><tbody>" +
    "<tr><td>Intro call</td><td>Dana</td><td>Tell me about yourself.</td></tr>" +
    "<tr><td>Technical</td><td>Priya</td><td>What does this one line do?</td></tr>" +
    "<tr><td>Systems</td><td>Tom</td><td>Would you deploy this on a Friday?</td></tr>" +
    "<tr><td>Portfolio</td><td>Hannah</td><td>Why is that not aligned?</td></tr>" +
    "<tr><td>Executive</td><td>David</td><td>None. He nods.</td></tr>" +
    "</tbody></table>" +
    "<h2>Open roles</h2>" +
    "<ul>" +
    "<li>Senior Backend Engineer. Must love reading.</li>" +
    "<li>Site Reliability Engineer. Samir would like to sleep.</li>" +
    "</ul>" +
    "<h2>Notes from David</h2>" +
    "<p>Fewer rounds.</p>";

  const OKR_PLANNING =
    "<h1>OKR Planning, Q1</h1>" +
    "<p>Draft 4. Three objectives at most. Nadia, this means three.</p>" +
    "<h2>1. Make checkout boring</h2>" +
    "<ul><li>Zero retry storms.</li><li>p95 latency under 400 ms.</li><li>No outages that have their own nickname.</li></ul>" +
    "<h2>2. Spend less without anyone noticing</h2>" +
    "<ul><li>Cut cloud spend by 20%.</li><li>Learn what misc-do-not-delete does.</li><li>Keep the coffee machine.</li></ul>" +
    "<h2>3. Launch one thing</h2>" +
    "<ul><li>One. Not three in the same week.</li><li>Agree on which Thursday.</li></ul>" +
    "<h2>Comments</h2>" +
    "<blockquote>David: Good.</blockquote>" +
    "<blockquote>Claire: Can objective 2 be objective 1?</blockquote>";

  const EMOJIPASTA_HOME =
    "<h1>Emojipasta</h1>" +
    "<p>Reads what you wrote. Shows what you meant.</p>" +
    "<h2>Pick a level</h2>" +
    "<table><thead><tr><th>Level</th><th>Type this</th><th>Good for</th></tr></thead><tbody>" +
    "<tr><td><strong>Mild</strong></td><td><code>/mild</code></td><td>Customers, auditors, and your manager's manager</td></tr>" +
    "<tr><td><strong>Medium</strong></td><td><code>/medium</code></td><td>Coworkers who can take a hint</td></tr>" +
    "<tr><td><strong>Spicy</strong></td><td><code>/spicy</code></td><td>Finding out what the rollback message really said</td></tr>" +
    "<tr><td><strong>Off</strong></td><td><code>/off</code></td><td>Hannah</td></tr>" +
    "</tbody></table>" +
    "<h2>This week at Northstar</h2>" +
    "<table><thead><tr><th>Award</th><th>Winner</th></tr></thead><tbody>" +
    "<tr><td>Fewest words, most feeling</td><td>David Chen</td></tr>" +
    "<tr><td>Most intense use of a full stop</td><td>Claire Moreau</td></tr>" +
    "<tr><td>Calmest message during an outage</td><td>Samir Patel</td></tr>" +
    "<tr><td>Loudest one-line change</td><td>Priya Raman</td></tr>" +
    "<tr><td>Channel with the most tension</td><td>#design-crit</td></tr>" +
    "</tbody></table>" +
    "<h2>How it works</h2>" +
    "<p>Your message stays plain text. The emojis are drawn by the font, which has a small neural network inside it. Copy any message, paste it somewhere else, and you get the plain words back.</p>" +
    "<p>Curious? Slackbot will tell you more if you ask about the font.</p>";

  const SENTRY_HOME =
    "<h1>Sentry</h1>" +
    "<p>Watching 14 services and 1 espresso machine.</p>" +
    "<h2>Last 7 days</h2>" +
    "<table><thead><tr><th>Issue</th><th>Events</th><th>Status</th></tr></thead><tbody>" +
    "<tr><td>RetryStormError in checkout-worker</td><td>2,914,006</td><td>Resolved</td></tr>" +
    "<tr><td>TimeoutError in report-export</td><td>212</td><td>Getting older</td></tr>" +
    "<tr><td>TypeError on the settings page</td><td>1</td><td>It was Nadia</td></tr>" +
    "<tr><td>LowPressureWarning on coffee-4f</td><td>19</td><td>Resolved</td></tr>" +
    "</tbody></table>";

  const LINEAR_HOME =
    "<h1>Linear</h1>" +
    "<p>Assigned to you: 4 issues. Two of them are the same issue.</p>" +
    "<h2>Your issues</h2>" +
    "<table><thead><tr><th>Issue</th><th>Title</th><th>Priority</th></tr></thead><tbody>" +
    "<tr><td>NOR-1224</td><td>Add the coffee machine to the status page</td><td>Urgent</td></tr>" +
    "<tr><td>NOR-1219</td><td>Find out what misc-do-not-delete does</td><td>High</td></tr>" +
    "<tr><td>NOR-1220</td><td>Find out what misc-do-not-delete does (do not close this one)</td><td>High</td></tr>" +
    "<tr><td>NOR-1107</td><td>Rename the final forecast</td><td>Low</td></tr>" +
    "</tbody></table>";

  const COFFEE_GIF =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="100%" role="img" aria-label="A coffee mug shaking on a desk">' +
    '<rect width="320" height="200" fill="#f6d9a8"/><rect y="150" width="320" height="50" fill="#8a5a3b"/>' +
    '<g><animateTransform attributeName="transform" type="translate" values="0 0;3 -1;-3 1;2 1;-2 -1;0 0" dur="0.35s" repeatCount="indefinite"/>' +
    '<path d="M196 92h16a20 20 0 0 1 0 40h-16" fill="none" stroke="#fff" stroke-width="9"/><rect x="118" y="78" width="80" height="76" rx="10" fill="#fff"/><rect x="126" y="84" width="64" height="9" rx="4" fill="#4a2a18"/>' +
    '<circle cx="143" cy="114" r="5" fill="#222"/><circle cx="173" cy="114" r="5" fill="#222"/><path d="M144 134q14-9 28 0" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/></g>' +
    '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M140 66q-8-10 0-20t0-20"><animate attributeName="opacity" values="0;1;0" dur="1.4s" repeatCount="indefinite"/></path><path d="M176 66q-8-10 0-20t0-20"><animate attributeName="opacity" values="0;1;0" dur="1.4s" begin="0.5s" repeatCount="indefinite"/></path></g></svg>';

  const DEPLOY_GIF =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="100%" role="img" aria-label="A progress bar that reaches 99 percent and starts again">' +
    '<rect width="320" height="200" fill="#1a1d21"/><text x="160" y="72" text-anchor="middle" font-family="monospace" font-size="20" fill="#e8e8e8">rolling back...</text>' +
    '<rect x="40" y="98" width="240" height="22" rx="11" fill="#3a3f45"/><rect x="40" y="98" width="0" height="22" rx="11" fill="#e01e5a"><animate attributeName="width" values="0;150;150;236;236;0" keyTimes="0;0.3;0.5;0.75;0.95;1" dur="4s" repeatCount="indefinite"/></rect>' +
    '<text x="160" y="152" text-anchor="middle" font-family="monospace" font-size="14" fill="#9aa0a6">retrying the retry</text></svg>';

  const channels = [
    {
      id: "eng-standup", kind: "channel", section: "favorites", name: "eng-standup",
      topic: "Async standup by 10:00 AM. Three lines. David reads these.", members: 14, unread: 0,
      tabs: [MESSAGES, canvas("standup-norms", "Standup Norms", STANDUP_NORMS), PINS],
      messages: [
        say(YDA, "slackbot", "9:00 AM", "Reminder: standup is open. What did you ship, what is next, and what is blocked? Three lines, please."),
        say(YDA, "tom", "9:04 AM", "Shipped: nothing. Next: nothing until January. Blocked by: the deploy freeze, which I support with my whole heart.", { reactions: [r("🧊", 6, true), r("🫡", 3)] }),
        say(YDA, "priya", "9:06 AM", "Yesterday: fixed Friday's retry loop. Today: writing tests for Friday's retry loop. Blocked by: Tom, who is reading my diff three times.", { reactions: [r("🫂", 8, true)] }),
        say(YDA, "lena", "9:11 AM", "Yesterday I closed 14 tickets. Eleven were duplicates of one ticket. That ticket asks us to stop filing duplicate tickets.", { reactions: [r("♻️", 5)] }),
        say(YDA, "nadia", "9:15 AM", "Quick question, and it is small. Could search also work offline? No rush. The customer call is at 11.", {
          reactions: [r("💀", 7, true)],
          thread: [
            reply("priya", "9:16 AM", "How offline?"),
            reply("nadia", "9:16 AM", "Like on a plane."),
            reply("tom", "9:17 AM", "There is wifi on planes."),
            reply("nadia", "9:18 AM", "The customer does not like the wifi on planes."),
            reply("marcus", "9:20 AM", "I put it in the backlog. The backlog works offline.", { reactions: [r("🪦", 4)] })
          ]
        }),
        say(NOW, "slackbot", "9:00 AM", "Reminder: standup is open. Yesterday the longest update was 214 words. It was about being concise."),
        say(NOW, "samir", "9:01 AM", "The 4th-floor coffee machine is down. I have declared a P0 in #inc-2026-12-24-coffee-machine-p0. Standup can wait.", { reactions: [r("🚨", 9), r("☕", 6, true)] }),
        say(NOW, "priya", "9:03 AM", "Yesterday: finished the tests. Today: reviewing the holiday on-call schedule. Blocked by: coffee."),
        say(NOW, "tom", "9:05 AM", "Same as Priya, but without the first two."),
        say(NOW, "hannah", "9:08 AM", "Design is blocked by whoever installed the new font. I typed one full stop and it came out with sparkles.", { reactions: [r("✨", 11, true), r("🕯️", 2)] }),
        say(NOW, "lena", "9:10 AM", "Today I am cleaning the build cache. It is 340 GB. 290 GB of it is one video named standup-final."),
        say(NOW, "nadia", "9:17 AM", "Today: Q1 planning. I moved three big launches into the first week of January so we can rest later.", { reactions: [r("🪦", 9, true), r("🫠", 5)] }),
        say(NOW, "marcus", "9:22 AM", "@David for visibility: the pipeline is green, the rollback held, and nothing is on fire except the coffee machine.", {
          id: "standup-noted", pinned: true,
          reactions: [r("👀", 8), r("🧯", 4)],
          thread: [
            reply("david", "9:24 AM", "Noted. Thanks.", { reactions: [r("👀", 12, true), r("🙏", 1)] }),
            reply("priya", "9:25 AM", "Is that a good noted or a bad noted?"),
            reply("tom", "9:25 AM", "There is a full stop after Thanks. That is a bad noted."),
            reply("nadia", "9:26 AM", "There is always a full stop after Thanks."),
            reply("hannah", "9:27 AM", "There is also a flame after Thanks. That could make it a good noted."),
            reply("lena", "9:28 AM", "He did not type the flame. The font typed the flame."),
            reply("claire", "9:30 AM", "He is excited.", { reactions: [r("🤨", 7, true)] }),
            reply("david", "9:41 AM", "Noted."),
            reply("tom", "9:41 AM", "He dropped the Thanks.", { reactions: [r("😱", 10, true)] })
          ]
        }),
        say(NOW, "dana", "9:45 AM", "The building locks at 3 today. Go home on schedule. HVAC shuts down at 4.", { reactions: [r("🎄", 13, true), r("🥶", 9)] })
      ]
    },
    {
      id: "prod-deploys", kind: "channel", section: "channels", name: "prod-deploys",
      topic: "Deploy freeze until January 4. Yes, this includes you.", members: 22, unread: 2, unreadLabel: "2 new",
      tabs: [MESSAGES, canvas("deploy-runbook", "Deploy Runbook", DEPLOY_RUNBOOK), PINS, FILES],
      messages: [
        say(FRI, "priya", "4:51 PM", "Pushing one small change before the weekend. It is one line.", { reactions: [r("😬", 6), r("🕯️", 4, true)] }),
        say(FRI, "tom", "4:52 PM", "It is Friday."),
        say(FRI, "priya", "4:52 PM", "It is one line, Tom."),
        say(FRI, "samir", "4:58 PM", "The deploy is live. Nobody touch production until the metrics settle.", { reactions: [r("🤞", 5)] }),
        say(FRI, "sentry", "5:03 PM", "New issue: RetryStormError in checkout-worker. 1 event."),
        say(FRI, "sentry", "5:04 PM", "RetryStormError in checkout-worker. 48k events. This issue is growing fast.", { reactions: [r("📈", 9), r("💀", 7, true)] }),
        say(FRI, "tom", "5:05 PM", "The one line is a while loop.", { reactions: [r("💀", 19, true), r("🏆", 3)] }),
        say(FRI, "priya", "5:06 PM", "Rolling back."),
        say(FRI, "samir", "5:19 PM", "The rollback is taking longer than expected. The rollback is also retrying.", {
          giphyCard: { query: "rolling back", caption: "Live view of the rollback", svgHtml: DEPLOY_GIF },
          reactions: [r("😭", 11, true)]
        }),
        say(FRI, "nadia", "5:24 PM", "Hi team! Is checkout slow for anyone else? Not urgent. I am only doing a live demo.", { reactions: [r("🫣", 14, true)] }),
        say(FRI, "david", "5:31 PM", "Following.", {
          reactions: [r("😨", 16, true)],
          thread: [
            reply("tom", "5:32 PM", "He is typing from a restaurant. I can feel it."),
            reply("claire", "5:33 PM", "He put his fork down.", { reactions: [r("🍴", 8, true)] })
          ]
        }),
        say(SAT, "samir", "12:41 AM", "Rollback complete. All systems are green. Total impact: 7 hours 43 minutes, one demo, and my weekend.", { reactions: [r("🫡", 12, true), r("❤️", 6)] }),
        say(SAT, "priya", "12:43 AM", "I am so sorry, everyone. I will never deploy on a Friday again."),
        say(SAT, "tom", "12:44 AM", "It is Saturday now. Technically you are clear to ship.", { reactions: [r("🚫", 9)] }),
        say(MON, "priya", "10:15 AM", "The postmortem is ready for review. Yes, Tom, I dated it Saturday.", {
          id: "postmortem", pinned: true,
          fileCard: { name: "postmortem-dec-19.pdf", kindLabel: "PDF", size: "2.4 MB", href: POSTMORTEM_PDF, download: true, iconKind: "pdf" },
          reactions: [r("📖", 5), r("🫂", 7, true)],
          thread: [
            reply("claire", "10:31 AM", "Page 4 lists the cost as one demo. What is the dollar value of a demo?"),
            reply("nadia", "10:32 AM", "Emotional or contractual?"),
            reply("claire", "10:32 AM", "Contractual."),
            reply("nadia", "10:34 AM", "$240K."),
            reply("claire", "10:34 AM", "And emotional?"),
            reply("nadia", "10:35 AM", "I still see the spinner.", { reactions: [r("🫂", 6, true)] })
          ]
        }),
        say(MON, "marcus", "10:32 AM", "The deploy freeze starts now and ends January 4. If you need an exception, write your reason in the runbook canvas so we can all enjoy it.", {
          id: "freeze-starts", pinned: true,
          reactions: [r("🧊", 15), r("🙌", 8)]
        }),
        say(YDA, "nadia", "2:10 PM", "Does the freeze apply to feature flags?", {
          reactions: [r("👀", 5)],
          thread: [
            reply("lena", "2:11 PM", "Yes."),
            reply("nadia", "2:12 PM", "What if the flag is very small?"),
            reply("tom", "2:12 PM", "Nadia."),
            reply("nadia", "2:13 PM", "Understood.")
          ]
        }),
        say(YDA, "lena", "4:40 PM", "Someone has booked a production deploy for Friday. Friday is December 25."),
        say(YDA, "marcus", "4:44 PM", "That is the recurring invite. It has outlived three managers. Nobody has permission to delete it.", { reactions: [r("👻", 8)] }),
        say(NOW, "samir", "8:50 AM", "Error rate is flat. Latency is flat. Nobody has pushed anything in three days. Best uptime we have ever had.", { id: "best-uptime", reactions: [r("🤔", 10), r("📈", 4)] }),
        say(NOW, "tom", "8:53 AM", "I have been saying this for nine years.", { reactions: [r("🐐", 7, true)] })
      ]
    },
    {
      id: "exec-updates", kind: "channel", section: "channels", name: "exec-updates",
      topic: "Announcements from leadership. Reply in threads. Claire reads the threads.", members: 148, unread: 1,
      tabs: [MESSAGES, canvas("q4-board-deck", "Q4 Board Deck", BOARD_DECK), PINS, FILES],
      messages: [
        say(MON, "claire", "8:30 AM", "Fiscal Q3 is closed. Revenue is up 14%, and we beat the plan by $1 million. Thank you, everyone. This was a huge team effort.", { reactions: [r("🎉", 64, true), r("🚀", 31), r("💰", 18)] }),
        say(MON, "claire", "8:34 AM", "We are also cutting Q4 spend by 20%. The slides have the details. These two messages are not related.", {
          id: "spend-cut", pinned: true,
          fileCard: { name: "q4-budget-slides.pdf", kindLabel: "PDF", size: "3.1 MB", href: BUDGET_PDF, download: true, iconKind: "pdf" },
          reactions: [r("📉", 22), r("🫠", 37, true), r("🎉", 1)],
          thread: [
            reply("tom", "8:36 AM", "We beat the plan, so we get less money?"),
            reply("claire", "8:37 AM", "Correct."),
            reply("tom", "8:37 AM", "What happens if we miss the plan?"),
            reply("claire", "8:38 AM", "Also less money.", { reactions: [r("🎯", 14, true)] }),
            reply("nadia", "8:41 AM", "Is the offsite affected?"),
            reply("claire", "8:42 AM", "The offsite is now an onsite."),
            reply("dana", "8:43 AM", "There will be a theme!", { reactions: [r("😶", 9)] }),
            reply("hannah", "8:44 AM", "Who reacted with the party popper?"),
            reply("claire", "8:45 AM", "I did.")
          ]
        }),
        say(MON, "david", "8:52 AM", "Great quarter. Stay focused.", {
          reactions: [r("🫡", 41), r("🔥", 12)],
          thread: [
            reply("hannah", "8:55 AM", "Four words. He is emotional."),
            reply("priya", "8:56 AM", "I am saving this for my performance review.")
          ]
        }),
        say(YDA, "claire", "11:00 AM", "Reminder: all vendor contracts under $5K are paused as of Monday. If something in the office stops working, please file a ticket before you file a complaint.", { id: "vendor-pause", reactions: [r("🧾", 6), r("👀", 13, true)] }),
        say(YDA, "dana", "3:02 PM", "The holiday party budget is now $11 per person. Pizza is confirmed. Drinks are tap water.", { reactions: [r("🍕", 38, true), r("🎄", 21)] }),
        say(NOW, "claire", "8:20 AM", "The Q4 board deck is in the canvas tab. Please stop leaving comments on slide 9. Slide 9 is meant to look like that.", { reactions: [r("9️⃣", 17, true)] })
      ]
    },
    {
      id: "design-crit", kind: "channel", section: "channels", name: "design-crit",
      topic: "Post work early. Be kind and be specific. Do not say 'make it pop'.", members: 17, unread: 0,
      tabs: [MESSAGES, PINS, FILES],
      messages: [
        say(TUE, "hannah", "10:02 AM", "Sharing brand system v4. New type scale, new spacing, same logo. Please do not ask about the logo.", {
          id: "brand-v4", pinned: true,
          fileCard: { name: "brand-system-v4.fig", kindLabel: "Figma file", size: "48 MB", href: BRAND_FIG, download: true, iconKind: "fig" },
          reactions: [r("😍", 7, true), r("📐", 3)]
        }),
        say(TUE, "nadia", "10:05 AM", "This looks great! Could the logo be bigger?"),
        say(TUE, "hannah", "10:05 AM", "No.", { reactions: [r("👑", 5, true)] }),
        say(TUE, "nadia", "10:11 AM", "What about the text under the logo?"),
        say(TUE, "hannah", "10:12 AM", "That is the name of the company, Nadia."),
        say(YDA, "hannah", "1:20 PM", "Serious question. Who changed the workspace font? I typed 'Final header, ready for review' and it came back looking like a group chat.", { reactions: [r("👀", 8), r("🤐", 4, true)] }),
        say(YDA, "nadia", "1:22 PM", "I like it. It has energy."),
        say(YDA, "hannah", "1:23 PM", "It is a header. It should have margins."),
        say(YDA, "nadia", "1:24 PM", "Replies to my messages are up 40%. People think I have feelings about the roadmap."),
        say(YDA, "hannah", "1:26 PM", "I copied the text into a blank document. There are no emojis in it. The letters are plain. The emojis are coming from inside the font.", {
          id: "inside-the-font",
          reactions: [r("😱", 13, true), r("🔦", 6)],
          thread: [
            reply("lena", "1:28 PM", "This is accurate. It happens when the text is shaped, before anything is drawn."),
            reply("hannah", "1:29 PM", "Fonts are not supposed to have opinions."),
            reply("tom", "1:31 PM", "You once made me sit through a talk about the letter g."),
            reply("hannah", "1:31 PM", "That was about respect.", { reactions: [r("🫡", 5, true)] })
          ]
        }),
        say(YDA, "hannah", "2:02 PM", "I have now set the words 'please advise' in nine typefaces. Only one of them begs.", { reactions: [r("🥺", 9)] }),
        say(NOW, "nadia", "9:50 AM", "Proposal: we launch the new header with the emojis in it and call it a brand refresh."),
        say(NOW, "hannah", "9:51 AM", "I have a master's degree.", { reactions: [r("🕊️", 6)] }),
        say(NOW, "marcus", "9:55 AM", "For what it is worth, the spacing around every emoji is perfect. Whoever built this cares about type.", { id: "perfect-spacing", reactions: [r("👀", 3)] }),
        say(NOW, "hannah", "9:56 AM", "That is what scares me.", { reactions: [r("😱", 4, true)] })
      ]
    },
    {
      id: "random", kind: "channel", section: "channels", name: "random",
      topic: "Not work. Dana can see this.", members: 131, unread: 3,
      tabs: [MESSAGES, PINS],
      messages: [
        say(YDA, "tom", "8:12 AM", "My espresso beans are gone again. Third bag this month. I labeled the bag. I labeled the label.", { id: "beans-gone", reactions: [r("🫘", 12, true), r("😢", 5)] }),
        say(YDA, "dana", "8:20 AM", "A friendly reminder that the kitchen is a shared space built on trust."),
        say(YDA, "tom", "8:21 AM", "The trust was single origin and cost $24.", { reactions: [r("💀", 15, true)] }),
        say(YDA, "samir", "8:26 AM", "I can pull the badge log for the 4th floor. Purely as a hobby."),
        say(YDA, "samir", "8:41 AM", "One badge at 6:38 AM. The name field says 'restricted'.", {
          id: "badge-log",
          reactions: [r("🕵️", 18, true), r("👀", 22)],
          thread: [
            reply("lena", "8:42 AM", "Who has a restricted badge?"),
            reply("samir", "8:42 AM", "Two people."),
            reply("tom", "8:42 AM", "Which two?"),
            reply("samir", "8:43 AM", "That is also restricted.", { reactions: [r("🫢", 9, true)] })
          ]
        }),
        say(YDA, "claire", "8:44 AM", "I would let this one go.", { reactions: [r("👀", 34, true), r("🤨", 11)] }),
        say(YDA, "dana", "11:30 AM", "I am ordering the pizza for tomorrow at noon. React with your choice. The budget allows three slices for every two people.", { reactions: [r("🍕", 23), r("🌶️", 9, true), r("🥬", 4), r("🍍", 2)] }),
        say(YDA, "tom", "11:32 AM", "Two people want pineapple. I am opening a second investigation."),
        say(YDA, "nadia", "4:15 PM", "Did you know you can type /spicy in here? I tried it while sharing my screen with a customer. We are much closer now.", {
          id: "try-spicy",
          reactions: [r("🌶️", 14), r("😳", 10, true)],
          thread: [
            reply("hannah", "4:17 PM", "Please type /off."),
            reply("nadia", "4:18 PM", "I did. Everything looked so cold.")
          ]
        }),
        say(NOW, "hannah", "8:31 AM", "Please stop sending me messages about the font. Ask Slackbot. Somehow it has the file."),
        say(NOW, "priya", "8:34 AM", "Can confirm. I asked Slackbot for the font and it sent me the file immediately.", { reactions: [r("👁️", 7, true)] }),
        say(NOW, "tom", "9:20 AM", "Lena can blame the boiler all she wants. The bean thief was the last one to touch that machine. I want a name.", {
          giphyCard: { query: "this is fine coffee", caption: "Artist's impression of the machine at 6:41 AM", svgHtml: COFFEE_GIF },
          reactions: [r("🧌", 16, true), r("☕", 8)]
        }),
        say(NOW, "david", "9:33 AM", "Let's stay focused.", { reactions: [r("🤔", 27, true)] }),
        say(NOW, "dana", "12:04 PM", "The pizza is in the kitchen and it is hot. Please form a line and not a crowd.", { reactions: [r("🍕", 44, true), r("🏃", 19)] }),
        say(NOW, "tom", "12:06 PM", "The two pineapple slices are still in the box. Nobody has come forward."),
        say(NOW, "samir", "12:09 PM", "I am standing next to the box. I can do this all day.", { reactions: [r("🍍", 21, true)] })
      ]
    },
    {
      id: "font-lab", kind: "channel", section: "channels", name: "font-lab",
      topic: "How the font works. Nobody will say why.", members: 6, unread: 0,
      tabs: [MESSAGES, PINS],
      messages: [
        say(TUE, "lena", "3:10 PM", "The mystery font does not call a server. I turned the network off and it still set my sentence on fire. There is a neural network inside the font file."),
        say(TUE, "marcus", "3:12 PM", "Inside the woff2?"),
        say(TUE, "lena", "3:13 PM", "Inside the woff2. It is a recurrent network with 256 states. Each state is a set of glyphs, and each step is a substitution rule in the GSUB table.", { id: "rnn-states", pinned: true, reactions: [r("🤯", 5, true), r("🧠", 3)] }),
        say(TUE, "tom", "3:15 PM", "So the font reads the whole sentence before it reacts."),
        say(TUE, "lena", "3:15 PM", "Left to right, one word at a time."),
        say(TUE, "tom", "3:16 PM", "I have coworkers who do not do that.", { reactions: [r("💀", 6, true)] }),
        say(YDA, "marcus", "10:05 AM", "I read the tables. It knows 4200 words, and the text shaper does all the inference. No JavaScript. Our text renderer is running a model and nobody filed a ticket.", {
          reactions: [r("🫢", 4)],
          thread: [
            reply("priya", "10:08 AM", "What is the latency?"),
            reply("marcus", "10:08 AM", "It is a font. The latency is reading."),
            reply("priya", "10:09 AM", "Can it hallucinate?"),
            reply("lena", "10:10 AM", "It put a rocket next to our Q4 budget."),
            reply("priya", "10:10 AM", "So yes.", { reactions: [r("🚀", 5, true)] })
          ]
        }),
        say(YDA, "lena", "2:31 PM", "Compiling the network into OpenType took longer than training it. Packing the weights into lookup tables came out to 300 KB.", { reactions: [r("📐", 4)] }),
        say(YDA, "samir", "2:33 PM", "How do you know how long it took to train?"),
        say(YDA, "lena", "2:41 PM", "I have to go to a meeting.", { id: "lena-meeting", reactions: [r("🤨", 5, true), r("🏃‍♀️", 3)] }),
        say(YDA, "marcus", "2:46 PM", "There are three levels. Mild, Medium, and Spicy use the same weights. Spicy just stops being polite about the result."),
        say(YDA, "tom", "2:48 PM", "Who would even use Spicy at work?"),
        say(YDA, "claire", "2:49 PM", "I wonder.", { reactions: [r("👀", 5, true)] }),
        say(YDA, "tom", "2:49 PM", "How long has Claire been in this channel?"),
        say(NOW, "lena", "9:35 AM", "I tried to explain this to the auditor. She asked where the model is hosted. I said it is hosted in the letters.", { id: "hosted-in-letters", reactions: [r("🔤", 5, true), r("💀", 4)] }),
        say(NOW, "samir", "9:44 AM", "If the font goes down, who gets the page?"),
        say(NOW, "lena", "9:45 AM", "If the font goes down, how will you read the page?", { reactions: [r("🧘", 4), r("🤯", 3, true)] })
      ]
    },
    {
      id: "secret-exec-lounge", kind: "private", section: "channels", name: "secret-exec-lounge",
      isPrivate: true, isHidden: true,
      topic: "Two members. Keep it that way.", members: 3, unread: 0,
      tabs: [MESSAGES, PINS],
      messages: [
        say(MON, "claire", "6:02 PM", "Off the record. When Tom writes 'sounds good', is Tom happy?"),
        say(MON, "david", "6:04 PM", "I have never known."),
        say(MON, "claire", "6:05 PM", "I turned that Emojipasta thing up to Spicy. For the first time in four years, I understand engineering."),
        say(MON, "david", "6:07 PM", "I have had it on Spicy since October.", { id: "spicy-since-october", pinned: true, reactions: [r("😳", 1)] }),
        say(MON, "claire", "6:07 PM", "David."),
        say(MON, "david", "6:09 PM", "Samir wrote 'the rollback is taking longer than expected' and I saw everything I needed to see.", { reactions: [r("💀", 1)] }),
        say(MON, "claire", "6:10 PM", "Do they know we can see it?"),
        say(MON, "david", "6:11 PM", "They think I am reading the words.", { reactions: [r("🤝", 1)] }),
        say(YDA, "claire", "8:46 AM", "You need to stop taking Tom's beans. Samir pulled the badge log."),
        say(YDA, "david", "8:48 AM", "They are very good beans."),
        say(YDA, "claire", "8:49 AM", "You are the COO. You can buy beans."),
        say(YDA, "david", "8:50 AM", "Not after the 20% cut."),
        say(YDA, "claire", "8:50 AM", "That is fair.", { reactions: [r("🫘", 1)] }),
        say(YDA, "claire", "5:30 PM", "Why do you answer everything with 'Noted. Thanks.'?"),
        say(YDA, "david", "5:33 PM", "In 2021 I wrote three paragraphs. Eleven people updated their resumes."),
        say(YDA, "david", "5:34 PM", "Now the font puts a flame on the end. People feel supported.", { reactions: [r("🔥", 1)] }),
        say(NOW, "claire", "8:44 AM", "They found the descaling contract. They know it was me."),
        say(NOW, "david", "8:46 AM", "I pulled the 6:41 shot. It made a noise."),
        say(NOW, "claire", "8:46 AM", "What kind of noise?"),
        say(NOW, "david", "8:47 AM", "A final one."),
        say(NOW, "claire", "8:48 AM", "So we did this together."),
        say(NOW, "david", "8:49 AM", "Noted. Thanks.", { reactions: [r("❤️", 1)] }),
        say(NOW, "claire", "11:02 AM", "David, why does this channel have three members?", { id: "three-members", reactions: [r("👀", 2, true)] })
      ]
    },
    {
      id: "inc-2026-12-24-coffee-machine-p0", kind: "channel", section: "alerts", name: "inc-2026-12-24-coffee-machine-p0",
      topic: "P0 | Espresso, 4th floor | IC: Samir | Comms: Dana | Status: Resolved", members: 61, unread: 4, unreadLabel: "4 new",
      tabs: [MESSAGES, canvas("incident-doc", "Incident Doc", COFFEE_INCIDENT), PINS],
      messages: [
        say(NOW, "samir", "8:02 AM", "Declaring a P0. The 4th-floor espresso machine is down. I am Incident Commander. Dana has comms. Please keep this channel free of speculation and grief.", { id: "coffee-p0", pinned: true, reactions: [r("🚨", 24), r("😭", 31, true)] }),
        say(NOW, "samir", "8:04 AM", "Impact: 100% of espresso and 100% of lattes. The drip coffee on the 2nd floor is up but degraded."),
        say(NOW, "tom", "8:06 AM", "The drip coffee on the 2nd floor has always been degraded.", { reactions: [r("💯", 17, true)] }),
        say(NOW, "priya", "8:09 AM", "First look: there is no pressure at the group head, and the drip tray is wet. The heater is hot, so it is not power."),
        say(NOW, "samir", "8:11 AM", "For the timeline: the last good shot was pulled at 6:41 AM."),
        say(NOW, "tom", "8:12 AM", "Pulled by whom?"),
        say(NOW, "samir", "8:12 AM", "The badge log says 'restricted'.", { reactions: [r("🕵️", 20, true)] }),
        say(NOW, "dana", "8:15 AM", "Company update: we know that some of you are tired. We hear you. We are also tired. The next update is in 30 minutes.", { reactions: [r("🫂", 26)] }),
        say(NOW, "lena", "8:22 AM", "I opened the back panel. There is a thick white layer on the inside of the boiler. It needs a deep clean. Nobody has touched it since October."),
        say(NOW, "nadia", "8:25 AM", "Is there a workaround? Customers are coming in at 10 and I promised them cappuccinos."),
        say(NOW, "marcus", "8:26 AM", "We have a failover region. It is the cafe across the street.", { id: "failover-cafe", reactions: [r("🧠", 23), r("🫡", 11)] }),
        say(NOW, "samir", "8:27 AM", "Failover approved. Marcus is routing traffic across the street. The rate limit is two drinks per person."),
        say(NOW, "claire", "8:29 AM", "Please hold. What is the unit cost of the failover region?", {
          reactions: [r("🧾", 9)],
          thread: [
            reply("marcus", "8:30 AM", "$7 per request."),
            reply("claire", "8:30 AM", "Is there a reserved instance?"),
            reply("marcus", "8:33 AM", "There is a loyalty card. The tenth request is free."),
            reply("claire", "8:33 AM", "Approved.", { reactions: [r("🎟️", 13, true)] })
          ]
        }),
        say(NOW, "lena", "8:41 AM", "Root cause found. The boiler was due for descaling on Monday. The contract costs $89 a month. The contract was paused on Monday.", { reactions: [r("😶", 28, true), r("🔍", 7)] }),
        say(NOW, "tom", "8:42 AM", "Paused by whom?"),
        say(NOW, "claire", "8:43 AM", "I would like to move this to a thread.", {
          id: "claire-thread",
          reactions: [r("🍿", 33, true), r("👀", 29)],
          thread: [
            reply("tom", "8:44 AM", "Here is the thread, Claire."),
            reply("claire", "8:45 AM", "The contract was under $5K. The policy was clear."),
            reply("priya", "8:47 AM", "We have spent $340 on lattes since 8:27."),
            reply("claire", "8:51 AM", "How do I turn the contract back on?"),
            reply("samir", "8:52 AM", "Added to the timeline. 8:52 AM: finance approves $89.", { reactions: [r("🎉", 22, true)] })
          ]
        }),
        say(NOW, "david", "8:53 AM", "How long?", { reactions: [r("😨", 18)] }),
        say(NOW, "samir", "8:54 AM", "90 minutes. The vendor is on the way and has asked us not to touch anything."),
        say(NOW, "samir", "10:24 AM", "The boiler is clean, the pressure is back, and the first shot came out smooth. We are pulling three more for statistical significance.", { reactions: [r("☕", 41, true), r("😭", 12)] }),
        say(NOW, "tom", "10:31 AM", "Tested in production. Pressure holds. Staying by the machine to monitor.", { reactions: [r("🫡", 14)] }),
        say(NOW, "linear", "10:36 AM", "Samir created NOR-1224: Add the coffee machine to the status page.", {
          unfurl: { site: "Linear", title: "NOR-1224: Add the coffee machine to the status page", description: "If it goes down, customers should know why we are like this.", url: "#", accentColor: "#5e6ad2", meta: "Urgent | Assigned to Marcus Bell" },
          reactions: [r("✅", 8)]
        }),
        say(NOW, "dana", "11:45 AM", "All clear. The espresso machine is back. Thank you for your patience and for keeping this blameless.", { reactions: [r("🎉", 36, true), r("❤️", 19)] }),
        say(NOW, "david", "11:46 AM", "Noted. Thanks.", { reactions: [r("👀", 15), r("☕", 6)] })
      ]
    },
    {
      id: "alerts-prod", kind: "channel", section: "alerts", name: "alerts-prod",
      topic: "Automated. If a human is talking in here, it is already bad.", members: 12, unread: 0, muted: true,
      tabs: [MESSAGES, PINS],
      messages: [
        say(TUE, "sentry", "5:04 PM", "Resolved: RetryStormError in checkout-worker. No events in the last 72 hours.", { reactions: [r("🙏", 6, true)] }),
        say(YDA, "sentry", "2:14 AM", "New issue: TypeError on the settings page. 1 user affected: nadia.", { reactions: [r("🙋", 4)] }),
        say(YDA, "nadia", "9:22 AM", "I was testing how it feels to be a user."),
        say(YDA, "sentry", "2:15 PM", "Regression: TimeoutError in report-export. p95 latency is 31 seconds. Nothing was deployed. It is just getting older.", { reactions: [r("🧓", 7, true)] }),
        say(YDA, "samir", "2:16 PM", "Acknowledged. Same."),
        say(NOW, "sentry", "6:41 AM", "Warning: LowPressureWarning on device coffee-4f. Last reading: 0 bar.", { id: "coffee-sentry", reactions: [r("👀", 9, true)] }),
        say(NOW, "sentry", "6:42 AM", "Critical: device coffee-4f has stopped responding."),
        say(NOW, "priya", "8:03 AM", "Who added the coffee machine to Sentry?"),
        say(NOW, "samir", "8:03 AM", "Someone who cares about this company.", { reactions: [r("🫡", 8, true)] }),
        say(NOW, "linear", "9:00 AM", "NOR-1198 is 400 days old today. It is assigned to Tom.", { reactions: [r("🎂", 9)] }),
        say(NOW, "tom", "9:12 AM", "I am letting it mature.", { reactions: [r("🧀", 6, true)] }),
        say(NOW, "sentry", "10:24 AM", "Resolved: LowPressureWarning on device coffee-4f. Pressure is 9 bar.", { reactions: [r("☕", 11, true)] })
      ]
    },
    {
      id: "dm-david", kind: "dm", section: "dms", name: "David Chen", userId: "david", isVip: true,
      topic: "Chief Operating Officer", members: 2, unread: 1,
      tabs: [MESSAGES, canvas("hiring-process", "Hiring Process", HIRING_PROCESS), canvas("okr-planning", "OKR Planning", OKR_PLANNING), FILES],
      messages: [
        say(TUE, "marcus", "2:00 PM", "Hi David, the postmortem is signed off and the budget numbers are ready. Do you want a call or a summary?"),
        say(TUE, "david", "2:14 PM", "Summary."),
        say(TUE, "marcus", "2:31 PM", "Q4 is on track. Hiring is two behind. The 20% cut comes out of cloud spend, not people."),
        say(TUE, "david", "2:32 PM", "Good.", { reactions: [r("🥲", 1, true)] }),
        say(YDA, "david", "4:05 PM", "Need the board forecast tonight."),
        say(YDA, "marcus", "4:48 PM", "Attached. V9 is the final one. V8 was also final, before I removed the honest notes.", {
          id: "forecast-v9", saved: true,
          fileCard: { name: "q4-board-forecast-v9-final.zip", kindLabel: "Zip", size: "4.2 MB", href: FORECAST_ZIP, download: true, iconKind: "zip" }
        }),
        say(YDA, "david", "4:50 PM", "Noted. Thanks.", { reactions: [r("🙏", 1, true)] }),
        say(NOW, "david", "9:48 AM", "Is there a v10?", { quote: "V9 is the final one." }),
        say(NOW, "marcus", "9:49 AM", "There is no v10."),
        say(NOW, "david", "9:50 AM", "There should be a v10.", { id: "forecast-v10", reactions: [r("💀", 1, true)] }),
        say(NOW, "david", "12:15 PM", "Do you have 5 minutes? Nothing bad.", { id: "nothing-bad" })
      ]
    },
    {
      id: "dm-tom", kind: "dm", section: "dms", name: "Tom Okafor", userId: "tom",
      topic: "Staff Infrastructure Engineer", members: 2, unread: 1,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "tom", "8:50 AM", "You saw the badge log. It is either David or Claire."),
        say(YDA, "marcus", "8:52 AM", "You cannot accuse the COO over beans."),
        say(YDA, "tom", "8:53 AM", "I am not accusing anyone. I am putting decaf in the same bag."),
        say(YDA, "marcus", "8:53 AM", "That is an HR violation.", { reactions: [r("😈", 1)] }),
        say(YDA, "tom", "8:54 AM", "That is a controlled experiment."),
        say(NOW, "tom", "9:36 AM", "David just told #random to stay focused. He looked exhausted. He has had no caffeine since yesterday and he does not know why.", { reactions: [r("💀", 1, true)] }),
        say(NOW, "marcus", "9:37 AM", "Tom."),
        say(NOW, "tom", "9:38 AM", "I have typed this one in the plain font so you know I am serious. It is him.", { id: "plain-font-tom", isPlainFont: true }),
        say(NOW, "tom", "12:11 PM", "He just asked me where I buy my beans. For a friend.")
      ]
    },
    {
      id: "dm-hannah", kind: "dm", section: "dms", name: "Hannah Brooks", userId: "hannah",
      topic: "Product Design Lead", members: 2, unread: 0,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "hannah", "1:40 PM", "Be honest with me. Did you install the font?"),
        say(YDA, "marcus", "1:43 PM", "I did not install the font."),
        say(YDA, "hannah", "1:43 PM", "That was very specific."),
        say(YDA, "marcus", "1:47 PM", "I may have reviewed the pull request."),
        say(YDA, "hannah", "1:47 PM", "It is a font, Marcus. What was there to review?"),
        say(YDA, "marcus", "1:49 PM", "A recurrent neural network."),
        say(YDA, "hannah", "1:50 PM", "I am going for a walk.", { reactions: [r("🫂", 1, true)] }),
        say(NOW, "hannah", "10:02 AM", "I measured the spacing. You were right. It is better than ours. If you tell Nadia, I will deny it.", { reactions: [r("🤐", 1, true)] })
      ]
    },
    {
      id: "dm-priya", kind: "dm", section: "dms", name: "Priya Raman", userId: "priya",
      topic: "Backend Engineering Lead", members: 2, unread: 0,
      tabs: [MESSAGES, FILES],
      messages: [
        say(MON, "priya", "9:20 AM", "Does the postmortem need a 'what went well' section?"),
        say(MON, "marcus", "9:22 AM", "Yes. That is the part where we heal."),
        say(MON, "priya", "9:31 AM", "I wrote 'the logs were very detailed'."),
        say(MON, "marcus", "9:32 AM", "Perfect.", { reactions: [r("🥹", 1)] }),
        say(MON, "priya", "9:34 AM", "Thank you for staying on the call until 1 AM. I owe you a coffee, infrastructure permitting."),
        say(NOW, "priya", "10:52 AM", "The infrastructure permits. Flat white?", { reactions: [r("☕", 1, true)] }),
        say(NOW, "marcus", "10:52 AM", "On my way. Do not push anything while I am in the elevator.")
      ]
    },
    {
      id: "dm-claire", kind: "dm", section: "dms", name: "Claire Moreau", userId: "claire",
      topic: "VP Finance", members: 2, unread: 1,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "claire", "1:15 PM", "Your cloud bill has a line called misc-do-not-delete. It costs $3100 a month. What is it?", { id: "misc-line" }),
        say(YDA, "marcus", "1:22 PM", "We are not sure. The person who named it left in 2019."),
        say(YDA, "claire", "1:23 PM", "Can I turn it off?"),
        say(YDA, "marcus", "1:23 PM", "You can turn it off once."),
        say(YDA, "claire", "1:25 PM", "I will leave it on.", { reactions: [r("🙏", 1, true)] }),
        say(NOW, "claire", "11:58 AM", "Someone has renamed the incident doc to 'The Claire Outage'. I can see the edit history, Marcus.")
      ]
    },
    {
      id: "dm-dana", kind: "dm", section: "dms", name: "Dana Whitfield", userId: "dana",
      topic: "Head of People Ops", members: 2, unread: 0,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "dana", "3:30 PM", "Hi Marcus! Quick check-in. You have 31 unused vacation days."),
        say(YDA, "marcus", "3:34 PM", "I have been meaning to take some."),
        say(YDA, "dana", "3:34 PM", "I know. It is a legal question now."),
        say(YDA, "marcus", "3:36 PM", "What if I take Friday off?"),
        say(YDA, "dana", "3:36 PM", "Friday is Christmas. You already have Friday off."),
        say(YDA, "marcus", "3:37 PM", "Then I am ahead of schedule.", { reactions: [r("😐", 1)] }),
        say(NOW, "dana", "10:05 AM", "I have booked you off for all of next week. Leave your laptop with me. We take rest seriously.", { reactions: [r("🥲", 1, true)] })
      ]
    },
    {
      id: "dm-nadia", kind: "dm", section: "dms", name: "Nadia Al-Mansoor", userId: "nadia",
      topic: "Senior Product Manager", members: 2, unread: 0,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "nadia", "10:40 AM", "Hi! Quick question."),
        say(YDA, "marcus", "11:02 AM", "Hi. What is the question?"),
        say(YDA, "nadia", "11:03 AM", "How hard would it be to rebuild search?"),
        say(YDA, "marcus", "11:04 AM", "Very hard."),
        say(YDA, "nadia", "11:04 AM", "What about a small version?"),
        say(YDA, "marcus", "11:05 AM", "The small version is the one we have."),
        say(YDA, "nadia", "11:06 AM", "Got it. I told the customer Thursday."),
        say(YDA, "marcus", "11:06 AM", "Which Thursday?"),
        say(NOW, "nadia", "9:20 AM", "Good news! They do not know which Thursday either.", { reactions: [r("🫠", 1, true)] })
      ]
    },
    {
      id: "dm-alp", kind: "dm", section: "external", name: "Alp Karavil", userId: "alp", orgBadge: "Goblins",
      topic: "Co-founder at Goblins", members: 2, unread: 1,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "alp", "4:12 PM", "Yo Marcus, heard your company installed my neural font across Slack."),
        say(YDA, "marcus", "4:15 PM", "Wait, you built Emojipasta Neural Sans? Hannah has been investigating for two days."),
        say(YDA, "alp", "4:18 PM", "Guilty. Tell Hannah the kerning is a feature.", { reactions: [r("💀", 1, true)] }),
        say(NOW, "alp", "9:28 AM", "Also side note: if anyone on your team has students at home, we built Goblins for Parents. A real AI math tutor that walks through homework step by step instead of giving away answers. https://goblins.com/parents", {
          unfurl: {
            site: "Goblins",
            title: "Goblins for Parents - Math tutoring that teaches, not tells",
            description: "Personal AI math tutor that guides K-12 students through homework step by step with real voice and whiteboard coaching.",
            url: "https://goblins.com/parents",
            accentColor: "#2EB67D",
            meta: "goblins.com/parents"
          },
          reactions: [r("🧮", 1), r("🚀", 1, true)]
        })
      ]
    },
    {
      id: "dm-kyle", kind: "dm", section: "external", name: "Kyle Renner", userId: "kyle", orgBadge: "CloudScale",
      topic: "Account Executive at CloudScale", members: 2, unread: 1,
      tabs: [MESSAGES, FILES],
      messages: [
        say(MON, "kyle", "9:00 AM", "Hey Marcus! Just bumping this to the top of your inbox."),
        say(TUE, "kyle", "9:00 AM", "Hey Marcus! Circling back on my bump."),
        say(YDA, "kyle", "9:00 AM", "Hope I am not being too pushy! I can hold 40% off the Enterprise package if we close by end of day."),
        say(YDA, "marcus", "9:48 AM", "You offered me 40% off by end of day last month."),
        say(YDA, "kyle", "9:48 AM", "Totally fair! That was a different day.", { reactions: [r("💀", 1, true)] }),
        say(NOW, "kyle", "9:00 AM", "Happy holidays, Marcus! Just floating this back up before you log off.")
      ]
    },
    {
      id: "dm-elena", kind: "dm", section: "external", name: "Elena Marchetti", userId: "elena", orgBadge: "AuditGrid",
      topic: "Lead Auditor at AuditGrid", members: 2, unread: 0,
      tabs: [MESSAGES, FILES],
      messages: [
        say(YDA, "elena", "10:12 AM", "Hello Marcus. Evidence item 14 is a screenshot of your team chat. Can you confirm if the flame is part of the security control?"),
        say(YDA, "marcus", "10:20 AM", "The flame is part of the font."),
        say(YDA, "elena", "10:21 AM", "Is the font in scope?"),
        say(YDA, "marcus", "10:21 AM", "I hope not."),
        say(YDA, "elena", "10:24 AM", "What does the font have access to?"),
        say(YDA, "marcus", "10:26 AM", "The letters."),
        say(YDA, "elena", "10:26 AM", "All of the letters?"),
        say(YDA, "marcus", "10:31 AM", "Yes. All of the letters.", { reactions: [r("📝", 1)] }),
        say(NOW, "elena", "9:15 AM", "Thank you. I have recorded the font as a vendor. Please have it complete the security questionnaire by January 8.", { id: "font-vendor", reactions: [r("🫠", 1, true)] })
      ]
    },
    {
      id: "app-slackbot", kind: "app", section: "apps", name: "Slackbot", userId: "slackbot",
      topic: "Reminders, simple questions, and one font", members: 1, unread: 0,
      tabs: [MESSAGES],
      messages: [
        say(TUE, "slackbot", "9:00 AM", "Hi Marcus. I am Slackbot. I set reminders, answer simple questions, and share files when asked."),
        say(TUE, "marcus", "4:55 PM", "Remind me every Thursday: do not deploy on Friday."),
        say(TUE, "slackbot", "4:55 PM", "Done. I will also remind Priya. She did not ask."),
        say(YDA, "slackbot", "5:00 PM", "The top three questions people asked me this week were: where is the pizza, who took the beans, and can I have the font. I can only help with one of those.", { id: "top-questions" }),
        say(NOW, "slackbot", "9:00 AM", "Reminder: do not deploy on Friday."),
        say(NOW, "marcus", "9:02 AM", "Thanks."),
        say(NOW, "slackbot", "9:02 AM", "You are welcome. I can see that you have the terminal open.", { reactions: [r("👁️", 1, true)] })
      ]
    },
    {
      id: "app-emojipasta", kind: "app", section: "apps", name: "Emojipasta", userId: "emojipasta",
      topic: "Reads what you wrote. Shows what you meant.", members: 1, unread: 1,
      tabs: [canvas("home", "Home", EMOJIPASTA_HOME), MESSAGES],
      messages: [
        say(MON, "emojipasta", "9:00 AM", "Thanks for installing Emojipasta. I read the message and draw the part you left out. You are on Medium. Type /mild, /medium, /spicy, or /off to change it."),
        say(TUE, "emojipasta", "9:00 AM", "Tone check: Tom wrote 'sounds good' 6 times yesterday. It sounded good 0 times.", { reactions: [r("💀", 1, true)] }),
        say(YDA, "marcus", "11:15 AM", "Can you tell me what David means by 'Noted. Thanks.'?"),
        say(YDA, "emojipasta", "11:15 AM", "I am a small neural network with 256 states. David has more."),
        say(NOW, "emojipasta", "9:00 AM", "Weekly report: I read 900 messages. Three were calm. Two members of leadership use Spicy. I am not allowed to say who.", { id: "leadership-spicy", reactions: [r("👀", 1, true)] })
      ]
    },
    {
      id: "app-sentry", kind: "app", section: "apps", name: "Sentry", userId: "sentry",
      topic: "Error monitoring", members: 1, unread: 0,
      tabs: [canvas("home", "Home", SENTRY_HOME), MESSAGES],
      messages: [
        say(MON, "sentry", "9:00 AM", "Weekly digest: 3 million errors, up from 38. One release is responsible.", {
          unfurl: { site: "Sentry", title: "RetryStormError: retry of retry failed, retrying", description: "checkout-worker | first seen Friday at 5:03 PM | last seen Saturday at 12:41 AM", url: "#", accentColor: "#e1567c", meta: "2,914,006 events | Resolved" },
          reactions: [r("🫠", 1, true)]
        }),
        say(YDA, "sentry", "2:15 PM", "You were mentioned in a stack trace."),
        say(NOW, "sentry", "10:24 AM", "All 14 services are healthy. Device coffee-4f is healthy. No active alerts.", { reactions: [r("🙏", 1, true)] })
      ]
    },
    {
      id: "app-linear", kind: "app", section: "apps", name: "Linear", userId: "linear",
      topic: "Issue tracking", members: 1, unread: 1,
      tabs: [canvas("home", "Home", LINEAR_HOME), MESSAGES],
      messages: [
        say(TUE, "linear", "11:20 AM", "Tom moved NOR-1198 from In Progress to In Progress."),
        say(YDA, "linear", "9:21 AM", "Nadia added the label 'quick win' to 47 issues.", { reactions: [r("😵‍💫", 1, true)] }),
        say(YDA, "linear", "9:24 AM", "Tom removed the label 'quick win' from 47 issues."),
        say(NOW, "linear", "10:36 AM", "Samir assigned you NOR-1224.", {
          id: "nor-1224",
          unfurl: { site: "Linear", title: "NOR-1224: Add the coffee machine to the status page", description: "If it goes down, customers should know why we are like this.", url: "#", accentColor: "#5e6ad2", meta: "Urgent | Due today" }
        })
      ]
    }
  ];

  const activity = [
    { id: "act-1", kind: "dm", actorId: "david", channelId: "dm-david", messageId: "nothing-bad", preview: "Do you have 5 minutes? Nothing bad.", time: "12:15 PM", unread: true },
    { id: "act-2", kind: "mention", actorId: "linear", channelId: "app-linear", messageId: "nor-1224", preview: "Samir assigned you NOR-1224.", time: "10:36 AM", unread: true },
    { id: "act-3", kind: "reaction", actorId: "hannah", channelId: "design-crit", messageId: "perfect-spacing", preview: "For what it is worth, the spacing around every emoji is perfect.", emoji: "👀", time: "9:56 AM", unread: true },
    { id: "act-4", kind: "thread", actorId: "tom", channelId: "eng-standup", messageId: "standup-noted", preview: "He dropped the Thanks.", time: "9:41 AM", unread: true },
    { id: "act-5", kind: "thread", actorId: "david", channelId: "eng-standup", messageId: "standup-noted", preview: "Noted. Thanks.", time: "9:24 AM", unread: false },
    { id: "act-6", kind: "dm", actorId: "elena", channelId: "dm-elena", messageId: "font-vendor", preview: "I have recorded the font as a vendor.", time: "9:15 AM", unread: false },
    { id: "act-7", kind: "reaction", actorId: "samir", channelId: "inc-2026-12-24-coffee-machine-p0", messageId: "failover-cafe", preview: "We have a failover region. It is the cafe across the street.", emoji: "🫡", time: "8:27 AM", unread: false },
    { id: "act-8", kind: "thread", actorId: "claire", channelId: "prod-deploys", messageId: "postmortem", preview: "Page 4 lists the cost as one demo. What is the dollar value of a demo?", time: "Monday", unread: false },
    { id: "act-9", kind: "reaction", actorId: "priya", channelId: "prod-deploys", messageId: "freeze-starts", preview: "The deploy freeze starts now and ends January 4.", emoji: "🧊", time: "Monday", unread: false }
  ];

  const drafts = [
    { id: "draft-1", channelId: "dm-david", text: "Hi David, when you say 'nothing bad', do you mean nothing bad for you, or nothing bad for", updatedAt: "12:16 PM" },
    { id: "draft-2", channelId: "random", text: "I know who took the beans. I am not going to say who, but their title has three letters and", updatedAt: "9:39 AM" },
    { id: "draft-3", channelId: "dm-claire", text: "Hi Claire, about the edit history on the incident doc, my laptop was unlocked and", updatedAt: "12:01 PM" }
  ];

  const todos = [
    { id: "todo-1", text: "Make v10 of the forecast. Change nothing. Rename the file.", channelId: "dm-david", due: "Today", done: false },
    { id: "todo-2", text: "Add the coffee machine to the status page", channelId: "inc-2026-12-24-coffee-machine-p0", due: "Today", done: false },
    { id: "todo-3", text: "Find out what misc-do-not-delete does without deleting it", channelId: "dm-claire", due: "January 4", done: false },
    { id: "todo-4", text: "Help a font fill in a security questionnaire", channelId: "dm-elena", due: "January 8", done: false },
    { id: "todo-5", text: "Pick up a loyalty card for the failover region", channelId: "inc-2026-12-24-coffee-machine-p0", due: "Today", done: true }
  ];

  const escapeHtml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const renderList = (heading, rows, emptyText) =>
    "<h1>" + heading + "</h1>" + (rows.length ? "<ul>" + rows.map((row) => "<li>" + row + "</li>").join("") + "</ul>" : "<p>" + emptyText + "</p>");

  const describeMessage = (message, body) =>
    body + "<br><small>" + escapeHtml(users[message.user].name) + ", " + message.day + " at " + message.time + "</small>";

  for (const id of Object.keys(users)) {
    users[id] = { id, personaKey: id, ...users[id] };
  }

  for (const channel of channels) {
    channel.messages.forEach((message, index) => {
      message.id = message.id || channel.id + "-" + (index + 1);
      (message.thread || []).forEach((item, position) => {
        item.id = message.id + "-reply-" + (position + 1);
      });
    });
    const pinned = channel.messages.filter((message) => message.pinned);
    const attached = channel.messages.filter((message) => message.fileCard);
    channel.tabs = channel.tabs.map((tab) => {
      if (tab === PINS) {
        return { ...tab, contentHtml: renderList("Pinned", pinned.map((message) => describeMessage(message, escapeHtml(message.text))), "Nothing is pinned here yet.") };
      }
      if (tab === FILES) {
        return { ...tab, contentHtml: renderList("Files", attached.map((message) => describeMessage(message, "<strong>" + message.fileCard.name + "</strong> (" + message.fileCard.size + ")")), "No files have been shared here yet.") };
      }
      return { ...tab };
    });
  }

  window.SLACK_WORLD = {
    workspace: { name: "Northstar Systems", domain: "northstar.slack.com", currentUserId: "marcus" },
    users, channels, activity, drafts, todos
  };
})();
