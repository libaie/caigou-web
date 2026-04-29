---
name: pharmaceutical-platform-scraper
description: Chrome extension scraping for pharmaceutical B2B platforms with request signing and response encryption
category: dev
---

# Pharmaceutical Platform Scraper

## Overview
Scraping data from pharmaceutical B2B platforms that use request signing and response encryption.

## Key Patterns

### Request Signing
- Inject sign script via CDP Runtime.evaluate
- Call sign(url) function
- Add signature to request headers

### Pagination
- buildBody function receives {param, token, page}
- Use dynamic page number, not hardcoded

### Data Decryption Pipeline
- Frontend passes full response to backend
- Backend extracts encrypted data using encryptDataPath
- Decrypts and applies field mapping via entryPath

## Config Fields
- use_page_sign: Enable sign script (0/1)
- sign_script: Full sign function code
- data_encrypt: Encryption type
- entry_path: Field mapping path
- encrypt_data_path: Encrypted data path

## Lessons
1. Cookie-only insufficient for most platforms
2. Config-driven essential for multi-platform
3. Separate entryPath vs encryptDataPath
4. Always pass page parameter to buildBody