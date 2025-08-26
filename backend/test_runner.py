#!/usr/bin/env python
"""
Test runner script for local development.

This script sets up the Django environment properly for running pytest locally.
Use this when you can't use Docker but want to run tests locally.
"""

import os
import sys
import django
from django.conf import settings
from django.test.utils import get_runner

if __name__ == "__main__":
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'rates_api.settings')
    django.setup()
    
    # Run pytest with Django settings
    import pytest
    sys.exit(pytest.main(['-v'] + sys.argv[1:]))