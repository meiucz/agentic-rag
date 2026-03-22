import pandas as pd
import os

data = {
    "EmployeeID": range(1, 21),
    "Name": [
        "Alice Johnson", "Bob Smith", "Carol White", "David Brown", "Eva Martinez",
        "Frank Lee", "Grace Kim", "Henry Wilson", "Iris Chen", "Jack Taylor",
        "Karen Davis", "Liam Moore", "Mia Anderson", "Noah Thomas", "Olivia Jackson",
        "Paul Harris", "Quinn Martin", "Rachel Thompson", "Sam Garcia", "Tina Lewis"
    ],
    "Department": [
        "Engineering", "Engineering", "Marketing", "HR", "Engineering",
        "Finance", "Engineering", "Marketing", "Finance", "HR",
        "Engineering", "Marketing", "Finance", "Engineering", "HR",
        "Finance", "Engineering", "Marketing", "Engineering", "Finance"
    ],
    "Role": [
        "Senior Dev", "Junior Dev", "Marketing Lead", "HR Manager", "Tech Lead",
        "Analyst", "Backend Dev", "Content Writer", "Finance Manager", "Recruiter",
        "Frontend Dev", "SEO Specialist", "Accountant", "DevOps", "HR Specialist",
        "CFO", "Data Scientist", "Brand Manager", "ML Engineer", "Auditor"
    ],
    "Salary": [
        95000, 65000, 78000, 70000, 110000,
        72000, 88000, 58000, 92000, 63000,
        82000, 61000, 75000, 98000, 67000,
        135000, 105000, 80000, 112000, 69000
    ],
    "Location": [
        "Hyderabad", "Bangalore", "Mumbai", "Hyderabad", "Chennai",
        "Bangalore", "Hyderabad", "Mumbai", "Chennai", "Hyderabad",
        "Bangalore", "Mumbai", "Hyderabad", "Chennai", "Bangalore",
        "Mumbai", "Hyderabad", "Chennai", "Bangalore", "Mumbai"
    ],
    "JoiningYear": [
        2019, 2022, 2020, 2018, 2017,
        2021, 2020, 2023, 2019, 2022,
        2021, 2023, 2020, 2018, 2022,
        2016, 2019, 2021, 2020, 2023
    ],
    "Performance": [
        "Excellent", "Good", "Excellent", "Average", "Excellent",
        "Good", "Good", "Average", "Excellent", "Good",
        "Good", "Average", "Good", "Excellent", "Average",
        "Excellent", "Excellent", "Good", "Excellent", "Good"
    ]
}

df = pd.DataFrame(data)
os.makedirs("data", exist_ok=True)
df.to_excel("data/employees.xlsx", index=False)
print("Sample Excel database created at data/employees.xlsx")
print(df.head())
