**1. What is the POC meant to prove?**
That a visitor can enter an email address on a simple webpage, submit it, and have it saved reliably. It only needs to prove this basic flow, not design, scale or marketing value.

**2. Who enters their email?**
Only our internal team and invited stakeholders, using a shared link. It is not for the public or real customers. No login is needed, and it should work in current desktop and mobile browsers.

**3. What result counts as success, and how is it measured?**
We will run 10 test submissions: 6 valid and unique, 2 invalid, 1 empty and 1 duplicate. It passes if:
- exactly 6 records are saved
- the other 4 save nothing new
- every submission shows the correct message within 2 seconds

**4. One address per submission, or several?**
One per submission. Several addresses entered together are treated as invalid.

**5. Where do the addresses go?**
They are stored in one simple database table with the email address and the submission date and time. Nothing is emailed to Tamer or sent to another system. The dev team can check the records directly in the database, so no admin screen or export is needed.

**6. What does the visitor see after pressing the button?**
They stay on the same page, the field clears, and they see: "Thank you. Your email has been submitted." If saving fails, their entry stays in the field and they see: "Something went wrong. Please try again."

**7. Should the page check the address is valid?**
Yes, but format only (such as name@example.com), after trimming spaces at the start and end. We don't need to check that the mailbox exists. Nothing is saved in these cases:
- **Empty:** "Please enter your email address."
- **Invalid:** "Please enter a valid email address." The entry stays in the field so it can be corrected.

**8. What happens when the same address is submitted twice?**
It is stored only once, ignoring upper and lower case, and the original record stays unchanged. The visitor sees: "This email has already been submitted."

**9. What page text and button label, and what is out?**
- **Heading:** "Enter your email"
- **Placeholder:** "name@example.com"
- **Button:** "Enter" (the keyboard Enter key does the same thing)

Sign-in, a privacy notice, consent wording, confirmation emails, CAPTCHA, analytics, an admin panel and custom branding are all out of scope. Because there is no privacy or consent wording, the page stays internal, and the test data is deleted when the POC ends.

**Final note:** These answers are the complete scope. For anything not covered, choose the simplest option and go ahead without checking with us.
