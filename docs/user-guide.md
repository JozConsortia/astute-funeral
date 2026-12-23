# Staff user guide

This guide is for the people who use the **admin dashboard** every day: reviewing applications, capturing walk-in
and telephone clients, answering messages, and managing the team.

- [Signing in](#signing-in)
- [The overview](#the-overview)
- [Applications](#applications)
- [Capturing an applicant](#capturing-an-applicant)
- [Messages and call-back requests](#messages-and-call-back-requests)
- [Email alerts](#email-alerts)
- [Team members (super admins)](#team-members-super-admins)
- [Your account](#your-account)
- [What applicants see](#what-applicants-see)
- [Good practice](#good-practice)

---

## Signing in

Go to **/admin** on the website (for example `https://www.your-domain.co.za/admin`) and sign in with your username
and password.

- **First sign-in.** A new team member receives a temporary password from a super admin. After signing in with it,
  you must choose your own password before you can do anything else.
- **Password rules.** At least 10 characters, with an uppercase letter, a lowercase letter, a number and a special
  character such as `! @ # ?`. A checklist shows your progress as you type.
- **Too many attempts.** After 8 failed sign-ins in 15 minutes from the same network, sign-in pauses for a while.
  Wait and try again.
- **Forgotten password.** Ask a super admin to use **Reset password** for you. If the only super admin has forgotten
  theirs, whoever looks after the server can recover the account (see
  [Deployment → Recovering a super admin](deployment.md#recovering-a-locked-out-super-admin)).
- **Staying signed in.** You stay signed in for up to 8 hours. Use **Sign out** at the bottom of the menu on shared
  computers. Signing out also clears any applicant you were halfway through capturing.

If you open a link to a dashboard page while signed out (for example from an alert email), you go straight back to
that page after signing in.

## The overview

The first page shows eight figures. Click any of them to open the matching list.

| Figure | Meaning |
|---|---|
| Total applications | Every application ever received |
| New | Not yet looked at |
| In review | Being checked |
| Approved / Declined | Decided |
| This month | Applications received since the 1st of this month |
| Monthly premiums | The total monthly premium of all **approved** policies |
| Messages awaiting reply | Messages and call-back requests nobody has answered yet |

Below them are the most recent applications and a count per plan.

## Applications

**Applications** lists every application, newest first.

- **Search** by name, ID number, reference number or phone number.
- **Filter** by status, plan and "This month". The filters stay in the page address, so you can bookmark or share a
  filtered list.
- **Export to Excel** downloads the list as it is currently filtered. ID and phone numbers are kept exactly as typed
  (no lost leading zeros).
- **Open an application** by clicking anywhere on its row.
- **Unsigned** next to a name means the applicant has not signed yet (see [Signatures](#signatures)).

### Inside an application

You see the policy (plan, cover, premium, payment method and deduction date), the main member, the family members
covered and the beneficiary. Next to the cellphone number are **call** and **WhatsApp** buttons.

At the bottom:

- **Status**: New → In review → Approved or Declined.
- **Internal notes**: only staff see these, for example *"Called client, debit order set up for the 25th"*.
- **Save changes**: saves the status and notes, and records your name and the time.
- **Download PDF**: downloads the application as a PDF, ready to email to the applicant for signing.
- **Print**: prints the application on a letterhead with the logo and business details, with the signature. An
  unsigned application prints with a blank line for the client to sign by hand.
- **Delete**: removes the application permanently. This cannot be undone.

### Signatures

Every application is signed **by hand**. The signature box on the form is left blank, so every new application
starts as **Signature outstanding**. Each application also shows whether the applicant chose a **Burial service** or a
**Cash benefit**.

To get it signed:

1. **Download application**: downloads a PDF of the application with a blank signature block. The applicant's email
   address (required on every application) is shown next to the button.
2. Email the PDF to the applicant. They check it, sign and date it, and send it back.
3. **Upload signed application**: upload the signed copy as a PDF (up to 8 MB), or a clear photo or scan (JPEG or
   PNG). A PDF then shows as **Signed application (PDF)** with an **Open** button.

The **Signature** section then shows who uploaded it and when.

Once saved, a signature cannot be changed or replaced. If one was recorded by mistake, delete the application and
capture it again.

### Reference numbers

Every application gets a reference such as **AF-261126-KV2E**: *AF*, the date it was submitted (YYMMDD), and four
letters or digits that are easy to read over the phone. Applicants see it when they apply and are asked to keep it.
It is the quickest way to find their application.

## Capturing an applicant

Use **Capture applicant** in the menu for walk-in and telephone clients. It is the same
four-step form applicants use online:

1. **Plan**
2. **Main member**: typing a South African ID number fills in the date of birth and gender.
3. **Family and beneficiary**: the plan limits how many spouses, children and extended family members can be added.
4. **Check and confirm**: everything on one page with **Change** links, then payment method, the applicant's consent
   and declaration, and their signature. Choose **The applicant signs now** and hand them the device, or **Signature
   to follow** for a telephone application and add the signature later (see [Signatures](#signatures)).

Captured applications are marked **captured** in the list and record who captured them. If the page is refreshed
part-way through, what you entered is kept until you sign out or close the browser tab.

## Messages and call-back requests

**Messages** holds everything sent through the website's contact form, plus **call-back requests** (just a name and
number) from the home page.

- Tabs: **Awaiting reply**, **Unread**, **Replied**, **All**. The menu shows how many await a reply.
- **Mark read / Mark unread** and **Delete**.
- **Reply** opens a composer with quick-reply templates. Choose how to send it:

| Button | What happens |
|---|---|
| **Send email** *(only when email is set up)* | The server emails your reply from the business address, with their message quoted underneath. |
| **Email name@…** | Opens your own email program with the reply ready. Press send there. |
| **WhatsApp** | Opens WhatsApp with the reply ready. Press send there. |
| **Call** / **Log a phone call** | Phones the person, or records that you spoke to them. |

Every reply is saved under the message with your name and the time, so the team can see who answered.

## Email alerts

Once email is set up (see [Configuration → Email](configuration.md#email-and-alerts)), the business mailbox receives
a short email for every **call-back request**, **message** and **online application**, with who to call and a link to
the dashboard. ID numbers are never included in these emails.

## Team members (super admins)

**Users** is only visible to super admins.

| Role | Can do |
|---|---|
| **Admin** | Applications, capturing applicants, messages, own account |
| **Super admin** | Everything an admin can do, plus managing team members |

- **+ Add user**: enter the person's name, a username, an optional email and their role. A **temporary password** is
  shown **once**, with a button to copy the sign-in details. Give them to the person in person or by phone. They
  must choose their own password when they first sign in.
- **Edit**: change the name, email, role, or deactivate the account.
- **Reset password**: issues a new temporary password; the old one stops working immediately.
- **Deactivate**: blocks sign-in from the person's next click, but keeps their history. **Activate** reverses it.
- **Delete**: removes the account permanently. Applications and replies they handled keep their name.

Safety rules: there must always be at least one active super admin, and nobody can demote, deactivate or delete
themselves.

## Your account

**My account** lets you change your name and email (your name appears next to your replies and changes) and your
password (you need your current one).

## What applicants see

Useful when helping someone on the phone:

- The home page offers **"Someone has passed away"** (24/7 call button and what to do next) and **"Plan ahead for my
  family"**. A green WhatsApp button floats at the bottom of every page.
- The online application has the same four steps as capturing, and ends with a box to sign in with a finger or
  mouse. Anyone who can't sign on their device is asked to call the office. Their answers survive a refresh (the
  signature does not, so they sign again). Afterwards they see
  their reference number, can copy it or send it to you on WhatsApp, and are told a consultant will call within one
  working day.
- Banking details are never collected online. Consultants complete the debit or stop order mandate by phone.
- The **Street address** box suggests addresses as they type. The free map data often lacks house and stand numbers
  and is sometimes wrong about the town or postal code, so check the address when you call them.

## Good practice

- Never share your password or write it down where others can see it. Each person should have their own account.
- Sign out on shared computers.
- Use internal notes so colleagues can see what has been done.
- Personal information is protected by law (POPIA). Only look at what you need for your work, and don't send ID
  numbers by email or WhatsApp.
