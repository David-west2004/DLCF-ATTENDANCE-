# Fellowship Attendance — User Guide

A practical guide for Ushers, Protocol, Evangelism, Follow-Up, and Secretariat teams using the Fellowship Attendance web app.

---

## 1. Getting Started & Installing as a Mobile App (PWA)

You can use Fellowship Attendance directly in your mobile or desktop browser, or install it as an app on your phone for faster access on service days.

### Installing on Chrome / Brave / Edge (Android & Desktop)
1. Open the app URL in Chrome, Brave, or Edge.
2. Tap the **Install** button in the top blue header (it appears automatically when your browser supports one-tap install).
3. If the header button does not appear, open your browser menu (**⋮**) and tap **Install app** or **Add to Home Screen**.

### Installing on Safari (iPhone / iPad)
1. Open the app URL in **Safari**.
2. Tap the **Share** icon at the bottom of the screen.
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.

### How Offline Check-In Caching Works
- Whenever you open the app with an internet connection, it automatically saves the active service and full member directory on your device.
- If your network signal drops during check-in, an amber banner appears at the top:
  **`Offline Mode: Check-ins saved locally (N queued)`**
- You can continue searching for existing members and tapping **Tick Present**. Those check-ins are queued safely on your phone and **automatically sync to the server** as soon as your connection returns.
- *Note:* Registering a brand-new member (**Save & Mark Present**) requires an active internet connection.

---

## 2. Check-In View (Ushers & Protocol Team)

The **Check-In** tab is the default screen when you open the app.

### Checking In Existing Members
1. Tap the search box (**`Search your name, phone, or department...`**).
2. Type any part of the member's **name**, **phone number**, **department/course**, or **academic level** (e.g., `100L`).
3. Tap **Tick Present** beside their name. The button immediately changes to **Present**.

### Registering Newcomers & First-Timers
1. Tap **New Member / First-Timer? Register Here** at the top of the Check-In screen (or tap **`+ Register "..." as a New Member`** if a search returns no match).
2. Fill in the **New Member Registration** form:
   - **Full Name (Surname First)** *(required)*
   - **Phone Number (e.g. 08012345678)** *(required)*
   - **Gmail Address (Optional)**
   - **Course / Dept** *(required)* and **Level** (`100L`, `200L`, `300L`, `400L`, `500L`, or `Graduate`)
   - **Hostel / Street Address** *(required)*
3. Tap **Save & Mark Present**.

#### How Phone Formatting & Duplicate Prevention Work
- **Automatic phone formatting:** You do not need to worry about `+234` vs `0`. Numbers like `2348012345678` or `8012345678` are automatically standardized to `08012345678`.
- **No duplicate profiles:** If the phone number or Gmail address already exists in the directory, the app links to the existing profile and marks them present for the current service instead of creating a duplicate record.

---

## 3. Teams View (Evangelism, Secretariat & Leadership)

### Unlocking & Locking Teams View
1. Tap **Teams View** in the top-right header (marked with a lock icon when locked).
2. In the **Team Leaders Access** prompt, enter the leadership PIN and tap **Unlock Dashboard**.
3. When you finish reviewing reports or handing the device back to an usher, tap **Lock View** inside the service card to return to the public Check-In screen. *(The dashboard also locks automatically when you close the browser tab.)*

### Creating or Switching the Active Service
- **Create / Update Today's or Another Service:** Under **Create or Switch Service Name**, type a service name (e.g., `Midweek Service`, `Vigil`), pick the date, and tap **Save & Set as Active Service**. All new check-ins on the Check-In tab will immediately count toward that service.
- **View Past Services:** Use the **Select Service Date** dropdown to switch between recorded services and review historical turnout, first-timers, and absentees.

### First-Timers (Evangelism & Follow-Up)
At the top of Teams View, summary cards show **Present**, **First-Timers**, and **Frequent Absentees** for the selected service.

In the **First-Timers (Evangelism & Follow-Up)** list:
- Tap the status badge next to a newcomer's name to cycle their follow-up progress:
  **`pending`** → **`contacted`** → **`visited`**
- Tap the **phone icon** to call them directly from your phone.
- **3-Attendance Auto-Graduation Rule:**
  - Visits **1 and 2**: The newcomer remains in the **First-Timers** follow-up list.
  - Visit **3**: On their 3rd recorded attendance, the system **automatically promotes them to an Established Member**, moving them out of the active First-Timers queue.

### Absentees & Frequent Absentees
The **Absentees** section lists established members who missed the selected service, showing their phone number, address, total attendances, and last attended date (or `Never attended`).
- Members who attended **0 or 1 of the last 3 services** (missing at least 2 recent services) are highlighted with a **Frequent Absentee** badge.
- Tap **Filter Frequent** to focus only on frequent absentees (**Showing Frequent Only**).
- Tap **Call** beside any absentee to dial them immediately.

### Reading Fellowship Trends & Insights
Scroll down to **Fellowship Trends & Insights** for four live overview cards:
1. **Directory & Retention:** Shows total directory size, **Established** members, **In Follow-Up** (active first-timers), **Graduated (3+)** former first-timers, and the Established vs. First-Timers ratio bar.
2. **Turnout Trend (Last 8 Services):** Compares total attendance and newcomer counts across the 8 most recent services.
3. **By Academic Level:** Shows check-in volume and member count per academic level.
4. **Top 5 Departments:** Highlights the 5 most active courses/departments by total check-ins.

### Exporting Attendance (CSV)
- Select the service you want in **Select Service Date** and tap **Export Selected CSV**.
- A spreadsheet file (`attendance-service-<id>.csv`) downloads with columns for **Full Name**, **Phone**, **Gmail**, **Course**, **Level**, **Address**, **Category** (`First-Timer` or `Member`), and **Check-In Time**.

### Sending Newsletters with Attachments
In **Send Gmail Newsletter**:
1. Choose the recipient group:
   - **All Members with Gmail**
   - **First-Timers (Selected Service)**
   - **Absentees (Selected Service)**
2. Enter a **Newsletter Subject** and write your announcement in the message box.
3. *(Optional)* Tap **Attach Image / File** to attach flyers, photos, or documents (images, `.pdf`, `.doc`, `.docx` — up to **5 files** and **10MB max** total). Tap the **X** on any file pill to remove it before sending.
4. Tap **Send Newsletter via Gmail**. Each recipient receives an individual email with no CC or BCC.

---

## 4. Quick Troubleshooting & FAQ

- **How do I refresh the member list on a phone?**
  Ensure you have an internet connection and reload the page (pull down to refresh or tap browser reload). The app fetches the latest directory and updates its offline cache.
- **Why does the app show "Offline Mode"?**
  Your device lost internet connectivity. Keep checking in existing members as normal—the queued count will sync automatically once signal returns.
- **Why can't I attach another file to a newsletter?**
  Newsletters allow up to **5 files** and **10MB total** per broadcast. Remove an existing file using the **X** button on its pill or compress large PDFs/images before attaching.
- **What if someone registers twice with a slightly different phone format?**
  Phone numbers are normalized (e.g., `+234...` and `0...` resolve to the same 11-digit format) and matched against existing phone numbers and Gmail addresses during registration, preventing duplicate records.
