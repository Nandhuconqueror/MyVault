# MyVault --- UI/UX Design Specification

**Version:** 1.0

## 1. Design direction

A calm, premium, trustworthy personal-finance utility. Use a clean light
interface with deep navy/blue as the primary brand color, restrained
teal/green for positive states, amber for upcoming items and red only
for overdue or destructive states. Support dark mode as a later release
requirement.

## 2. Design principles

-   Privacy first: show masked values by default.
-   Clarity: distinguish cards, identity documents, bills and calendar
    events.
-   Low-friction: common actions should take a small number of steps.
-   Reassurance: explain encryption and permissions in plain language.
-   Accessible: scalable type, screen-reader labels, contrast compliance
    and minimum 44pt/48dp touch targets.
-   No sensitive lock-screen content.

## 3. Suggested design tokens

  Token            Suggested value   Use
  ---------------- ----------------- ------------------------
  Primary          `#173B70`         Brand, primary actions
  Primary light    `#EAF1FA`         Selected surfaces
  Background       `#F7F9FC`         App background
  Surface          `#FFFFFF`         Cards and sheets
  Text primary     `#172033`         Main text
  Text secondary   `#687386`         Supporting text
  Success          `#16845B`         Paid/completed
  Warning          `#B7791F`         Upcoming
  Danger           `#C43D45`         Overdue/delete
  Border           `#E3E8EF`         Dividers and outlines

Typography: system font (SF Pro on iOS, Roboto on Android), with a clear
type scale: 28/24/20/16/14/12. Use tabular numerals for amounts and
dates.

## 4. Information architecture

Bottom navigation: 1. Home 2. Vault 3. Calendar 4. Settings

The Vault screen contains Cards, Documents and Other Records categories.
Reminders can be accessed from Home and Calendar.

## 5. Screen inventory

  -----------------------------------------------------------------------
  Screen                  Main content            Primary action
  ----------------------- ----------------------- -----------------------
  Welcome                 Value proposition and   Get started
                          privacy summary         

  Sign in / Register      Account fields and      Continue
                          verification            

  Vault setup             Biometric, passcode and Secure my vault
                          recovery explanation    

  Home dashboard          Upcoming payments,      Add reminder
                          events, quick actions   

  Vault overview          Category tiles and      Add item
                          search                  

  Card list               Masked card tiles,      Add card
                          issuer and expiry       

  Card form               Card type, nickname,    Save securely
                          issuer, permitted       
                          details                 

  Card detail             Masked number, expiry,  Reveal / Edit
                          safe metadata           

  Document list           Document category tiles Add document

  Document form           Type, metadata, file    Save securely
                          picker/camera           

  Document detail         Masked metadata and     View securely
                          attachment preview      

  Reminder form           Amount, date,           Save reminder
                          recurrence, alert       
                          offsets                 

  Reminder detail         Due date, amount,       Mark paid
                          status and actions      

  Calendar                Month/week/agenda and   Add event
                          event indicators        

  Event form              Event type, title, date Save event
                          and recurrence          

  Notification settings   Permission state and    Save
                          preferences             

  Security settings       Biometrics, sessions,   Manage
                          recovery                

  Export/delete           Confirmation and        Continue
                          re-authentication       
  -----------------------------------------------------------------------

## 6. Key component specifications

-   **Card tile:** issuer/network label, user nickname, masked last four
    digits, expiry. Never show CVV.
-   **Document tile:** document type, custom label, masked identifier,
    expiry if applicable, attachment indicator.
-   **Reminder tile:** title, due date, optional amount, status chip and
    quick action.
-   **Calendar event marker:** use different icons for birthdays,
    payments and renewals; do not rely on color alone.
-   **Secure reveal:** press-to-reveal or tap-to-reveal with
    re-authentication, short reveal duration and automatic re-masking on
    background.
-   **Empty states:** provide one clear action, e.g. "Add your first
    document."
-   **Destructive actions:** confirmation sheet with explicit item name
    and consequences.

## 7. Dashboard layout

1.  Header: greeting, secure-vault status and profile/settings shortcut.
2.  Quick actions: Add Card, Add Document, Add Reminder, Add Event.
3.  Upcoming payments: next few due items ordered by due date.
4.  Upcoming occasions: birthdays and special days.
5.  Recent vault activity: safe metadata only.

## 8. Interaction behavior

-   Use bottom sheets for simple choices and full screens for data-entry
    forms.
-   Validate inline and explain why a field is needed.
-   Use date and recurrence pickers with clear timezone behavior.
-   Confirm successful encryption/save without implying a government
    document was verified.
-   Require re-authentication before revealing sensitive information or
    exporting.
-   On app background, immediately obscure sensitive screens and clear
    transient plaintext from view state where feasible.
-   Provide loading, empty, offline, retry and permission-denied states.

## 9. Accessibility and localization

-   Support English initially; design layouts to accommodate Tamil and
    other languages.
-   Avoid hard-coded text widths; support larger font settings.
-   Provide labels for icons and meaningful focus order.
-   Use color plus text/icon for status.
-   Format currency, dates and times according to user locale; store
    timestamps in UTC with an IANA timezone identifier for recurrence
    interpretation.

## 10. Design deliverables for the design phase

-   Low-fidelity wireframes for all MVP screens.
-   High-fidelity Android and iOS screen designs.
-   Component library and token sheet.
-   Clickable prototype covering onboarding, add document, add card,
    create reminder and calendar event.
-   Empty, loading, error, offline and permission-denied variants.
