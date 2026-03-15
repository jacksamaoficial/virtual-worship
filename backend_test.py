#!/usr/bin/env python3
"""
Backend API Testing for Virtual Worship
Tests all endpoints including auth, content APIs, and AI integration
"""

import requests
import sys
import json
from datetime import datetime

class VirtualWorshipAPITester:
    def __init__(self, base_url="https://ministerio-integral.preview.emergentagent.com"):
        self.base_url = base_url
        self.session_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log(self, message, test_name=None):
        """Log test results"""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")
        if test_name and "❌ Failed" in message:
            self.failed_tests.append(test_name)

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
            
        if self.session_token and 'Authorization' not in test_headers:
            test_headers['Authorization'] = f'Bearer {self.session_token}'

        self.tests_run += 1
        self.log(f"Testing {name}... ({method} {endpoint})", name)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=15)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ Passed - Status: {response.status_code}", name)
                try:
                    return success, response.json()
                except:
                    return success, response.text
            else:
                self.log(f"❌ Failed - Expected {expected_status}, got {response.status_code}", name)
                try:
                    error_detail = response.json()
                    self.log(f"   Error detail: {error_detail}", name)
                except:
                    self.log(f"   Error text: {response.text}", name)
                return False, {}

        except Exception as e:
            self.log(f"❌ Failed - Exception: {str(e)}", name)
            return False, {}

    def test_basic_api_health(self):
        """Test basic API connectivity"""
        self.log("\n=== BASIC API HEALTH TESTS ===")
        success, _ = self.run_test("API Root", "GET", "/", 200)
        return success

    def test_seed_data(self):
        """Test seed data endpoint"""
        self.log("\n=== SEED DATA TEST ===")
        success, response = self.run_test("Seed Data", "POST", "/seed", 200)
        if success:
            self.log("✅ Data seeded successfully")
        return success

    def test_articles_api(self):
        """Test articles endpoints"""
        self.log("\n=== ARTICLES API TESTS ===")
        
        # Get all articles
        success1, articles = self.run_test("Get Articles", "GET", "/articles", 200)
        
        # Test category filter
        success2, _ = self.run_test("Get Articles by Category", "GET", "/articles?category=teologia", 200)
        
        # Test single article if available
        success3 = True
        if success1 and articles and len(articles) > 0:
            article_id = articles[0].get('article_id')
            if article_id:
                success3, _ = self.run_test("Get Single Article", "GET", f"/articles/{article_id}", 200)
        
        return all([success1, success2, success3])

    def test_resources_api(self):
        """Test resources endpoints"""
        self.log("\n=== RESOURCES API TESTS ===")
        
        # Get all resources
        success1, _ = self.run_test("Get Resources", "GET", "/resources", 200)
        
        # Test filters
        success2, _ = self.run_test("Get Resources by Category", "GET", "/resources?category=leccion", 200)
        success3, _ = self.run_test("Get Resources by Age", "GET", "/resources?age_group=ninos", 200)
        
        return all([success1, success2, success3])

    def test_sermons_api(self):
        """Test sermons endpoints"""
        self.log("\n=== SERMONS API TESTS ===")
        
        success1, sermons = self.run_test("Get Sermons", "GET", "/sermons", 200)
        
        # Test filters
        success2, _ = self.run_test("Get Sermons by Category", "GET", "/sermons?category=fe", 200)
        success3, _ = self.run_test("Get Sermons by Bible Book", "GET", "/sermons?bible_book=Juan", 200)
        
        # Test single sermon
        success4 = True
        if success1 and sermons and len(sermons) > 0:
            sermon_id = sermons[0].get('sermon_id')
            if sermon_id:
                success4, _ = self.run_test("Get Single Sermon", "GET", f"/sermons/{sermon_id}", 200)
        
        return all([success1, success2, success3, success4])

    def test_devotionals_api(self):
        """Test devotionals endpoints"""
        self.log("\n=== DEVOTIONALS API TESTS ===")
        
        success1, _ = self.run_test("Get Devotionals", "GET", "/devotionals", 200)
        success2, devotional = self.run_test("Get Today's Devotional", "GET", "/devotionals/today", 200)
        
        if success2 and devotional:
            self.log(f"✅ Today's devotional: {devotional.get('title', 'No title')}")
        
        return all([success1, success2])

    def test_music_api(self):
        """Test music endpoints"""
        self.log("\n=== MUSIC API TESTS ===")
        
        success1, music = self.run_test("Get Music", "GET", "/music", 200)
        success2, _ = self.run_test("Get Music by Category", "GET", "/music?category=cifrado", 200)
        
        # Test single music item
        success3 = True
        if success1 and music and len(music) > 0:
            music_id = music[0].get('music_id')
            if music_id:
                success3, _ = self.run_test("Get Single Music Item", "GET", f"/music/{music_id}", 200)
        
        return all([success1, success2, success3])

    def test_podcasts_api(self):
        """Test podcasts endpoints"""
        self.log("\n=== PODCASTS API TESTS ===")
        
        success1, _ = self.run_test("Get Podcasts", "GET", "/podcasts", 200)
        success2, featured = self.run_test("Get Featured Podcast", "GET", "/podcasts/featured", 200)
        
        if success2 and featured:
            self.log(f"✅ Featured podcast: {featured.get('title', 'No title')}")
            if featured.get('spotify_url'):
                self.log(f"✅ Spotify URL present: {featured['spotify_url'][:50]}...")
        
        return all([success1, success2])

    def test_bible_qa_api(self):
        """Test Bible Q&A with AI"""
        self.log("\n=== BIBLE Q&A (AI) API TESTS ===")
        
        test_question = "¿Qué significa Juan 3:16?"
        success, response = self.run_test(
            "Ask Bible Question", 
            "POST", 
            "/bible-qa", 
            200, 
            data={"question": test_question}
        )
        
        if success and response:
            answer = response.get('answer', '')
            if answer and len(answer) > 10:
                self.log(f"✅ AI generated answer (length: {len(answer)} chars)")
                self.log(f"   Question: {test_question}")
                self.log(f"   Answer preview: {answer[:100]}...")
            else:
                self.log("❌ AI answer too short or empty")
                return False
        
        return success

    def test_verse_images_api(self):
        """Test verse images API"""
        self.log("\n=== VERSE IMAGES API TESTS ===")
        
        test_data = {
            "verse_text": "El Señor es mi pastor, nada me faltará",
            "verse_reference": "Salmos 23:1",
            "background_color": "#2563EB",
            "text_color": "#FFFFFF",
            "font_style": "serif",
            "format_type": "post"
        }
        
        success, response = self.run_test(
            "Create Verse Image Config", 
            "POST", 
            "/verse-images", 
            200, 
            data=test_data
        )
        
        if success and response:
            self.log(f"✅ Verse image config created: {response.get('image_id', 'No ID')}")
        
        return success

    def test_auth_endpoints(self):
        """Test auth-related endpoints"""
        self.log("\n=== AUTH ENDPOINTS TESTS ===")
        
        # Test session endpoint (should fail without session_id)
        success1, _ = self.run_test("Auth Session (no session_id)", "GET", "/auth/session", 422)
        
        # Test /auth/me (should fail without auth)
        success2, _ = self.run_test("Get Current User (no auth)", "GET", "/auth/me", 401)
        
        return all([success1, success2])

    def run_all_tests(self):
        """Run comprehensive test suite"""
        self.log("🚀 Starting Virtual Worship API Tests")
        self.log(f"📡 Testing API at: {self.base_url}")
        
        test_results = {
            "api_health": self.test_basic_api_health(),
            "seed_data": self.test_seed_data(),
            "articles": self.test_articles_api(),
            "resources": self.test_resources_api(),
            "sermons": self.test_sermons_api(),
            "devotionals": self.test_devotionals_api(),
            "music": self.test_music_api(),
            "podcasts": self.test_podcasts_api(),
            "bible_qa": self.test_bible_qa_api(),
            "verse_images": self.test_verse_images_api(),
            "auth": self.test_auth_endpoints(),
        }
        
        # Summary
        self.log("\n" + "="*50)
        self.log("📊 TEST SUMMARY")
        self.log("="*50)
        self.log(f"✅ Tests Passed: {self.tests_passed}/{self.tests_run}")
        self.log(f"❌ Tests Failed: {len(self.failed_tests)}")
        
        if self.failed_tests:
            self.log("\n🔥 Failed Tests:")
            for test in self.failed_tests:
                self.log(f"   • {test}")
        
        self.log(f"\n📈 Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Test results by category
        self.log("\n📋 Results by Category:")
        for category, passed in test_results.items():
            status = "✅" if passed else "❌"
            self.log(f"   {status} {category.upper().replace('_', ' ')}")
        
        return self.tests_passed == self.tests_run


def main():
    tester = VirtualWorshipAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1


if __name__ == "__main__":
    sys.exit(main())