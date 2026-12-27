export const PRIVACY_PATH = "/privacy/";
export const PRIVACY_TITLE = "Privacy Policy | Narendra Kaduru";
export const PRIVACY_DESCRIPTION =
  "How Narendra Kaduru handles visit statistics, consent, contact messages and hosting logs.";
export const PRIVACY_UPDATED = "December 27, 2026";

export const PRIVACY_MARKDOWN = `# Privacy Policy

This is the personal portfolio and engineering journal of Narendra Kaduru. It has no user accounts, comments or newsletter. This page explains what data is processed when you visit the site or contact me, why it is processed, and how you can exercise your rights.

**Last updated:** ${PRIVACY_UPDATED}

## Who is responsible

Narendra Kaduru  
Andhra Pradesh, India  
Email: [kadurunarendra@gmail.com](mailto:kadurunarendra@gmail.com)

## Hosting and technical logs

The site is hosted on Netlify. When your browser requests a page, Netlify receives the technical data needed to deliver it: your IP address, the time of the request, the requested URL, the referring URL, and the browser and operating system your browser reports. Netlify keeps these request logs to run and protect the service. I do not receive those raw logs through this site. The legal basis is my legitimate interest in providing a stable, secure website (Art. 6(1)(f) GDPR where applicable).

See the [Netlify privacy notice](https://www.netlify.com/privacy/).

## Visit statistics

Visit statistics are optional and load only after you click **Allow** in the visit statistics card. Nothing is sent to Google Analytics or to my first-party visit log before you make that choice.

When you allow visit statistics, the site records:

- **First-party visit log:** your IP address; the approximate location Netlify derives from it (country, region, city and timezone); the page path you opened; the referring URL if your browser sends one; your user-agent string and the browser, operating system and device type parsed from it; your browser language and timezone; and the request time in India Standard Time (IST).
- **Google Analytics 4:** the page address, referring page, browser and device information, and an IP address that Google uses to derive a rough location.

A Netlify Function writes the first-party log as a new row in a private spreadsheet in my Google Drive through the Google Sheets API. The spreadsheet is owned by me, and Google LLC provides the storage. I use this log only to understand which pages are read, where readers come from and which devices they use. I do not use it for advertising, profiling or automated decision-making, and I do not sell it. I review the spreadsheet periodically and delete visit rows older than 12 months, unless a security incident requires keeping a specific row longer.

The legal basis is your consent (Art. 6(1)(a) GDPR where applicable, and consent under India's Digital Personal Data Protection Act, 2023 where applicable).

Google Analytics is provided by Google Ireland Limited and its affiliates. It sets cookies and processes data under the [Google Privacy Policy](https://policies.google.com/privacy). The site tells Google Analytics not to use Google Signals or ad personalisation. Google Analytics data is kept according to the retention settings in my Google Analytics account.

## Cookies and browser storage

| Name | Type | Purpose | Lifetime |
| --- | --- | --- | --- |
| \`nk-analytics-consent\` | localStorage | Remembers your **Allow** or **No, thanks** choice so the card does not ask on every page. It stays in your browser and is not included in visit logs. | Until you clear site data or change the choice |
| \`_ga\` | Cookie, only after Allow | Google Analytics: tells visitors apart. | Up to two years |
| \`_ga_*\` | Cookie, only after Allow | Google Analytics: keeps measurement session state. | Up to two years |

Fonts are self-hosted. The site does not set advertising cookies. If you click **No, thanks**, the site does not load Google Analytics and does not send a visit log. If you withdraw consent later, it stops both and removes the Google Analytics cookies set for this site.

To change your choice, use **Cookie settings** in the footer of every page.

## Contact form and email

If you send a message through the contact form, the name, email address, subject and message you enter are delivered to me through EmailJS and sent to my email inbox. I use them only to reply to you. I keep contact emails for as long as needed to handle your enquiry and for a reasonable period afterwards for record-keeping, then delete them. Please do not include passwords, API keys or other secrets in the form. See the [EmailJS privacy policy](https://www.emailjs.com/legal/privacy-policy/).

## External links

Posts and the footer link to external sites such as GitHub, LinkedIn, CodePen and Instagram, and articles cite other websites. No data is sent to those sites until you click a link. Their own privacy policies apply after that.

## Your rights

Depending on where you live, you may have the right to:

- ask what personal data I hold about you and receive a copy;
- correct inaccurate data;
- delete your data;
- restrict or object to processing;
- receive your data in a portable format;
- withdraw consent at any time, without affecting processing that already happened;
- complain to a data protection authority. In India this is the Data Protection Board of India; in the EU/EEA it is your local supervisory authority.

To make a request, email me at the address above. To find a visit-log row, include the approximate date and time and the IP address or page you used. I will delete rows when you ask, unless I must keep them for a legal or security reason.

## Changes to this policy

I will update this page when the site or its tools change, and the "Last updated" date above will change too. If a change needs fresh consent, the visit statistics card will ask again.
`;
