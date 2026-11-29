# Custom questions

The participant interface renders published Google Form questions as CommonTime HTML controls. Answers are posted to that form's own respondent endpoint. It does not load an editable Google Form into the main interface or copy anybody's submitted answers.

The two current meeting forms are connected in `form-questions.json`. Refresh their definitions after editing questions:

    node sync-form-questions.mjs "https://docs.google.com/forms/d/e/FORM_ID/viewform"

Commit and publish the resulting registry. The public definition parser is an unofficial Google Forms representation; changes at Google can require updates. It imports text, paragraph, multiple choice, checkbox, and dropdown questions. Unsupported question types, branching, and custom validation require the Google Forms alternative. Images and decorative content are omitted.

For new host-created forms, add `apps-script/CustomQuestionLinks.gs` to the host Apps Script project. `getCustomWebsiteShareDetails()` returns a shareable participant URL with a snapshot of the active form's questions. Connect the sidebar's custom share action to that function. Refresh the link after editing questions. This integration helper is source code, not an already installed update to the host project. It uses the project's existing external-request permission.

Questions supplied in a URL are public display metadata, not credentials. They are validated against the exact respondent URL before rendering. They do not grant calendar access or override Google Forms access rules. Verified-email collection, sign-in requirements, CAPTCHA, quizzes, file uploads, and other unsupported behaviors should use Google Forms.

After a submission, the custom screen does not claim successful acceptance based only on iframe loading. Google’s actual receipt is available in a collapsed details section. A confirmation email or calendar invitation remains the scheduling confirmation. No participant responses are stored in the registry or local storage.
