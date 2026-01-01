import pandas as pd
import json
import re

# 1. READ THE FILE (The ingredients)
# Now reading directly from the Excel file
filename = "channel-wise-grievance-data.xlsx" 

# We skip the first 2 rows because they are just titles, not data
df = pd.read_excel(filename, skiprows=2)

# 2. RENAME THE COLUMNS (Making them easy to read)
df = df.rename(columns={
    'Grievance Id': 'id',
    'Created Date': 'date',
    'Reported by User Name': 'user',
    'Complaint Location': 'location',
    'Complaint Subject': 'subject',
    'Complaint Description': 'description',
    'Current Status': 'status',
    'Current Department Name': 'department',
    'Ward Name': 'ward',
    'Closing Remark': 'remark'
})

# 3. ADD THE AI SMARTS (The secret sauce)
# This adds the "is_urgent" tag if it finds scary words
urgent_words = ["danger", "accident", "hazard", "health", "urgent", "fire", "death"]

def check_urgent(text):
    text = str(text).lower()
    return any(word in text for word in urgent_words)

df['is_urgent'] = (df['subject'] + " " + df['description']).apply(check_urgent)

# 4. SAVE THE RESULT (The finished cake!)
# This creates the JSON file for your app
df.to_json('grievance_data.json', orient='records', indent=2)

print("🎉 Hooray! grievance_data.json has been created!")