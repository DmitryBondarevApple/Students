#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ReferencesEditDeleteTester:
    def __init__(self, base_url="https://dev-project-56.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def login(self, email, password):
        """Login and get session cookies"""
        print(f"\n🔐 Logging in as {email}")
        success, response = self.run_test(
            "Login",
            "POST",
            "api/auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success:
            print("✅ Login successful - session established")
            return True
        else:
            print("❌ Login failed")
            return False

    def test_references_crud(self):
        """Test complete CRUD operations for references"""
        print("\n📚 Testing References CRUD Operations")
        
        # 1. Create a test reference
        test_name = f"Test Disease {datetime.now().strftime('%H%M%S')}"
        test_desc = "Test description for CRUD testing"
        
        create_data = {
            "type": "disease",
            "name": test_name,
            "description": test_desc
        }
        
        success, response = self.run_test(
            "Create Reference",
            "POST",
            "api/references",
            200,
            data=create_data
        )
        
        if not success or 'id' not in response:
            print("❌ Cannot continue CRUD test without successful creation")
            return False
        
        ref_id = response['id']
        print(f"   Created reference with ID: {ref_id}")
        
        # 2. Test update (PUT)
        updated_name = f"{test_name} - UPDATED"
        updated_desc = "Updated description via API test"
        
        update_data = {
            "name": updated_name,
            "description": updated_desc
        }
        
        success, response = self.run_test(
            "Update Reference",
            "PUT",
            f"api/references/{ref_id}",
            200,
            data=update_data
        )
        
        if success:
            # Verify the update worked
            if response.get('name') == updated_name:
                print(f"   ✅ Name updated correctly: {response.get('name')}")
            else:
                print(f"   ⚠️ Name update issue: Expected '{updated_name}', got '{response.get('name')}'")
            
            if response.get('description') == updated_desc:
                print(f"   ✅ Description updated correctly")
            else:
                print(f"   ⚠️ Description update issue: Expected '{updated_desc}', got '{response.get('description')}'")
        
        # 3. Test partial update (only name)
        partial_name = f"{test_name} - PARTIAL UPDATE"
        partial_data = {"name": partial_name}
        
        success, response = self.run_test(
            "Partial Update Reference (name only)",
            "PUT",
            f"api/references/{ref_id}",
            200,
            data=partial_data
        )
        
        if success and response.get('name') == partial_name:
            print(f"   ✅ Partial update successful: {response.get('name')}")
        
        # 4. Test delete
        success, response = self.run_test(
            "Delete Reference",
            "DELETE",
            f"api/references/{ref_id}",
            200
        )
        
        if success:
            print(f"   ✅ Reference deleted successfully")
            
            # 5. Verify deletion by trying to get the deleted reference
            success, response = self.run_test(
                "Verify Deletion (should fail)",
                "GET",
                f"api/references/{ref_id}",
                404
            )
            
            if success:
                print("   ✅ Deletion verified - reference no longer exists")
            else:
                print("   ⚠️ Deletion verification failed - reference might still exist")
        
        return True

    def test_error_cases(self):
        """Test error handling"""
        print("\n🚫 Testing Error Cases")
        
        # Test update non-existent reference
        self.run_test(
            "Update Non-existent Reference",
            "PUT",
            "api/references/non-existent-id",
            404,
            data={"name": "Should fail"}
        )
        
        # Test delete non-existent reference
        self.run_test(
            "Delete Non-existent Reference",
            "DELETE",
            "api/references/non-existent-id",
            404
        )
        
        # Test update with empty data
        # First create a reference to test with
        create_data = {
            "type": "disease",
            "name": f"Error Test {datetime.now().strftime('%H%M%S')}",
            "description": "For error testing"
        }
        
        success, response = self.run_test(
            "Create Reference for Error Testing",
            "POST",
            "api/references",
            200,
            data=create_data
        )
        
        if success and 'id' in response:
            ref_id = response['id']
            
            # Test update with empty data
            self.run_test(
                "Update with Empty Data",
                "PUT",
                f"api/references/{ref_id}",
                400,
                data={}
            )
            
            # Clean up
            self.run_test(
                "Cleanup Error Test Reference",
                "DELETE",
                f"api/references/{ref_id}",
                200
            )

def main():
    print("🧪 VetControl References Edit/Delete API Testing")
    print("=" * 60)
    
    # Setup
    tester = ReferencesEditDeleteTester()
    
    # Login
    if not tester.login("admin@vetcontrol.ru", "admin123"):
        print("❌ Cannot proceed without login")
        return 1

    # Test CRUD operations
    if not tester.test_references_crud():
        print("❌ CRUD testing failed")
        return 1
    
    # Test error cases
    tester.test_error_cases()

    # Print results
    print(f"\n📊 Test Results")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())