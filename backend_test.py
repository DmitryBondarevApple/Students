#!/usr/bin/env python3
"""
VetControl Backend API Testing Suite
Tests all API endpoints for the veterinary management system
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class VetControlAPITester:
    def __init__(self, base_url="https://dev-project-56.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.access_token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
        # Test credentials from test_credentials.md
        self.admin_creds = {"email": "admin@vetcontrol.ru", "password": "admin123"}
        self.vet_creds = {"email": "vet@vetcontrol.ru", "password": "vet123"}

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    {details}")
        if success:
            self.tests_passed += 1
        else:
            self.failed_tests.append({"name": name, "details": details})

    def make_request(self, method: str, endpoint: str, data: Dict = None, 
                    expected_status: int = 200, use_auth: bool = True) -> tuple[bool, Dict]:
        """Make API request and validate response"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        if use_auth and self.access_token:
            headers['Authorization'] = f'Bearer {self.access_token}'
        
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers)
            elif method.upper() == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method.upper() == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url, headers=headers)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            success = response.status_code == expected_status
            try:
                response_data = response.json()
            except:
                response_data = {"text": response.text, "status_code": response.status_code}
            
            return success, response_data
            
        except Exception as e:
            return False, {"error": str(e)}

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test login with admin credentials
        success, response = self.make_request(
            'POST', 'auth/login', 
            self.admin_creds, 
            expected_status=200, 
            use_auth=False
        )
        
        if success and 'access_token' in response:
            self.access_token = response['access_token']
            self.user_data = response
            self.log_test("Admin Login", True, f"User: {response.get('name', 'N/A')}, Role: {response.get('role', 'N/A')}")
        else:
            self.log_test("Admin Login", False, f"Response: {response}")
            return False

        # Test /me endpoint
        success, response = self.make_request('GET', 'auth/me')
        self.log_test("Get Current User (/me)", success, f"Email: {response.get('email', 'N/A')}")

        # Test invalid login
        success, response = self.make_request(
            'POST', 'auth/login',
            {"email": "invalid@test.com", "password": "wrong"},
            expected_status=401,
            use_auth=False
        )
        self.log_test("Invalid Login (401)", success, "Should reject invalid credentials")

        return True

    def test_dashboard_endpoints(self):
        """Test dashboard endpoints"""
        print("\n📊 Testing Dashboard Endpoints...")
        
        success, response = self.make_request('GET', 'dashboard')
        if success:
            kpi = response.get('kpi', {})
            alerts = response.get('alerts', [])
            recent_events = response.get('recent_events', [])
            sites_summary = response.get('sites_summary', [])
            
            self.log_test("Dashboard Data", success, f"Animals: {kpi.get('total_animals', 0)}, Alerts: {len(alerts)}, Events: {len(recent_events)}, Sites: {len(sites_summary)}")
        else:
            self.log_test("Dashboard Data", success, f"Response: {response}")
        
        success, response = self.make_request('GET', 'dashboard/analytics')
        if success:
            weekly_trends = response.get('weekly_trends', [])
            self.log_test("Dashboard Analytics", success, f"Weekly trends: {len(weekly_trends)} weeks")
        else:
            self.log_test("Dashboard Analytics", success, f"Response: {response}")

    def test_animals_endpoints(self):
        """Test animals endpoints"""
        print("\n🐄 Testing Animals Endpoints...")
        
        # Get all animals
        success, response = self.make_request('GET', 'animals')
        if success and isinstance(response, dict):
            animals_count = response.get('total', 0)
            items = response.get('items', [])
            self.log_test("Get All Animals", success, f"Found {animals_count} animals ({len(items)} in page)")
            
            # Test search
            success, response = self.make_request('GET', 'animals?search=001')
            if success and isinstance(response, dict):
                search_count = response.get('total', 0)
                self.log_test("Search Animals", success, f"Search results: {search_count}")
            else:
                self.log_test("Search Animals", False, f"Response: {response}")
            
            # Test filters
            success, response = self.make_request('GET', 'animals?status=active')
            if success and isinstance(response, dict):
                active_count = response.get('total', 0)
                self.log_test("Filter Animals by Status", success, f"Active animals: {active_count}")
            else:
                self.log_test("Filter Animals by Status", False, f"Response: {response}")
            
            # Get specific animal if available
            if animals_count > 0:
                success, animals_list = self.make_request('GET', 'animals')
                if success and isinstance(animals_list, dict) and animals_list.get('items'):
                    animal_id = animals_list['items'][0].get('id')
                    if animal_id:
                        success, response = self.make_request('GET', f'animals/{animal_id}')
                        self.log_test("Get Animal by ID", success, f"Animal: {response.get('number', 'N/A')}")
        else:
            self.log_test("Get All Animals", False, f"Response: {response}")

    def test_events_endpoints(self):
        """Test events endpoints"""
        print("\n📅 Testing Events Endpoints...")
        
        success, response = self.make_request('GET', 'events')
        if success and isinstance(response, dict):
            events_count = response.get('total', 0)
            items = response.get('items', [])
            self.log_test("Get All Events", success, f"Found {events_count} events ({len(items)} in page)")
            
            # Test event type filter
            success, response = self.make_request('GET', 'events?type=vaccination')
            if success and isinstance(response, dict):
                vacc_count = response.get('total', 0)
                self.log_test("Filter Events by Type", success, f"Vaccination events: {vacc_count}")
            else:
                self.log_test("Filter Events by Type", False, f"Response: {response}")
        else:
            self.log_test("Get All Events", False, f"Response: {response}")

    def test_disease_cases_endpoints(self):
        """Test disease cases endpoints"""
        print("\n🏥 Testing Disease Cases Endpoints...")
        
        success, response = self.make_request('GET', 'disease-cases')
        if success and isinstance(response, dict):
            cases_count = response.get('total', 0)
            items = response.get('items', [])
            self.log_test("Get All Disease Cases", success, f"Found {cases_count} cases ({len(items)} in page)")
            
            # Test status filter
            success, response = self.make_request('GET', 'disease-cases?status=active')
            if success and isinstance(response, dict):
                active_count = response.get('total', 0)
                self.log_test("Filter Cases by Status", success, f"Active cases: {active_count}")
            else:
                self.log_test("Filter Cases by Status", False, f"Response: {response}")
            
            # Get specific case if available
            if cases_count > 0:
                success, cases_list = self.make_request('GET', 'disease-cases')
                if success and isinstance(cases_list, dict) and cases_list.get('items'):
                    case_id = cases_list['items'][0].get('id')
                    if case_id:
                        success, response = self.make_request('GET', f'disease-cases/{case_id}')
                        self.log_test("Get Disease Case by ID", success, f"Case status: {response.get('status', 'N/A')}")
        else:
            self.log_test("Get All Disease Cases", False, f"Response: {response}")

    def test_references_endpoints(self):
        """Test references endpoints"""
        print("\n📚 Testing References Endpoints...")
        
        ref_types = ['disease', 'symptom', 'vaccine', 'drug', 'breed']
        for ref_type in ref_types:
            success, response = self.make_request('GET', f'references?type={ref_type}')
            count = len(response) if isinstance(response, list) else 0
            self.log_test(f"Get {ref_type.title()}s", success, f"Found {count} items")
        
        # Test general references endpoint
        success, response = self.make_request('GET', 'references')
        total_count = len(response) if isinstance(response, list) else 0
        self.log_test("Get All References", success, f"Total references: {total_count}")

    def test_users_endpoints(self):
        """Test users endpoints"""
        print("\n👥 Testing Users Endpoints...")
        
        success, response = self.make_request('GET', 'users')
        users_count = len(response) if isinstance(response, list) else 0
        self.log_test("Get All Users", success, f"Found {users_count} users")

    def test_farms_endpoints(self):
        """Test farms/sites endpoints"""
        print("\n🏢 Testing Farms/Sites Endpoints...")
        
        success, response = self.make_request('GET', 'farms')
        farms_count = len(response) if isinstance(response, list) else 0
        self.log_test("Get All Farms", success, f"Found {farms_count} farms")
        
        success, response = self.make_request('GET', 'sites')
        sites_count = len(response) if isinstance(response, list) else 0
        self.log_test("Get All Sites", success, f"Found {sites_count} sites")

    def test_logout(self):
        """Test logout endpoint"""
        print("\n🚪 Testing Logout...")
        
        success, response = self.make_request('POST', 'auth/logout')
        self.log_test("Logout", success, "Should clear auth cookies")

    def run_all_tests(self):
        """Run all API tests"""
        print("🧪 Starting VetControl API Tests...")
        print(f"🌐 Base URL: {self.base_url}")
        
        # Test authentication first
        if not self.test_auth_endpoints():
            print("❌ Authentication failed - stopping tests")
            return False
        
        # Test all other endpoints
        self.test_dashboard_endpoints()
        self.test_animals_endpoints()
        self.test_events_endpoints()
        self.test_disease_cases_endpoints()
        self.test_references_endpoints()
        self.test_users_endpoints()
        self.test_farms_endpoints()
        self.test_logout()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"   Total Tests: {self.tests_run}")
        print(f"   Passed: {self.tests_passed}")
        print(f"   Failed: {len(self.failed_tests)}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"   - {test['name']}: {test['details']}")
        
        return len(self.failed_tests) == 0

def main():
    tester = VetControlAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())