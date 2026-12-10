# Aegis

Aegis is a SAAS project dedicated to the protection of the email communications of companies, using the integrations with their tenants and spaces on microsoft 365 and google gmail/workspace.

## Process

- We monitor the inboxes inside the organization reading each received email
- Detect common patterns using on phishing or impersonation
- Check headers, metadata and other info
- Analyze and classify the messages using LLMs
- Mark and create the threat
- Notify the admins and quarantine the threats
- Using company rules to take actions over the threats or wait for the admins to take action
- Identify the people on the organization with more risks and suggests trainings or actions
- Generate campaigns for training and send fake attacks emails
- Monitor and watch the response from the target people on the trainings
- See the improvement on the risks for those people

## Considerations

- Were gonna start with microsoft
- We need to have a list of accounts to monitor inside the tenant
- Each step of detection is thinked to remove the obvious threats from the pipeline and the noise like spam or marketing emails to
