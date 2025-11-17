# Firebase Security Rules

## 🔐 Firestore Database Rules

Go to: **Firebase Console → Firestore Database → Rules**

### For Testing/Development (Open Access)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read, write: if true;
    }
    
    // Attendance collection
    match /attendance/{attendanceId} {
      allow read, write: if true;
    }
    
    // Test collection (for testing)
    match /test/{testId} {
      allow read, write: if true;
    }
  }
}
```

### For Production (Authenticated Users Only)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - authenticated users can read/write
    match /users/{userId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && request.auth.uid == userId;
    }
    
    // Attendance collection - authenticated users can read/write
    match /attendance/{attendanceId} {
      allow read, write: if request.auth != null;
    }
    
    // Test collection - authenticated users only
    match /test/{testId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Recommended Production Rules (More Secure)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // Users collection
    match /users/{userId} {
      // Anyone authenticated can read users (for face recognition)
      allow read: if isAuthenticated();
      
      // Only authenticated users can create new users
      allow create: if isAuthenticated() 
        && request.resource.data.keys().hasAll(['name', 'employeeId', 'phone', 'embedding'])
        && request.resource.data.name is string
        && request.resource.data.employeeId is string
        && request.resource.data.phone is string
        && request.resource.data.embedding is list;
      
      // Only owner can update/delete
      allow update, delete: if isOwner(userId);
    }
    
    // Attendance collection
    match /attendance/{attendanceId} {
      // Authenticated users can read their own attendance
      allow read: if isAuthenticated() 
        && (resource == null || resource.data.userId == request.auth.uid);
      
      // Authenticated users can create attendance records
      allow create: if isAuthenticated()
        && request.resource.data.keys().hasAll(['userId', 'date'])
        && request.resource.data.userId == request.auth.uid;
      
      // Users can only update their own attendance
      allow update: if isAuthenticated()
        && resource.data.userId == request.auth.uid
        && request.resource.data.userId == request.auth.uid;
      
      // No deletes allowed
      allow delete: if false;
    }
    
    // Test collection - for testing only
    match /test/{testId} {
      allow read, write: if isAuthenticated();
    }
  }
}
```

---

## 📦 Firebase Storage Rules

Go to: **Firebase Console → Storage → Rules**

### For Testing/Development (Open Access)
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow all reads and writes
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

### For Production (Authenticated Users Only)
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Helper function
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Face images storage
    match /faces/{imageId} {
      // Authenticated users can read face images
      allow read: if isAuthenticated();
      
      // Authenticated users can upload face images
      allow write: if isAuthenticated()
        && request.resource.size < 5 * 1024 * 1024  // Max 5MB
        && request.resource.contentType.matches('image/.*');
    }
    
    // Test files
    match /test/{testId} {
      allow read, write: if isAuthenticated();
    }
    
    // Deny all other paths
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🔑 Enable Anonymous Authentication

Go to: **Firebase Console → Authentication → Sign-in method**

1. Click on **"Anonymous"** provider
2. Click **"Enable"** toggle
3. Click **"Save"**

This allows users to sign in anonymously, which is required for the app to work.

---

## 📝 Step-by-Step Setup Instructions

### 1. Set Up Firestore Rules
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `face-recoginition-de3f4`
3. Click **Firestore Database** in the left menu
4. Click on the **Rules** tab
5. Copy and paste the rules above (start with testing rules)
6. Click **Publish**

### 2. Set Up Storage Rules
1. In Firebase Console, click **Storage** in the left menu
2. Click on the **Rules** tab
3. Copy and paste the storage rules above
4. Click **Publish**

### 3. Enable Anonymous Authentication
1. Click **Authentication** in the left menu
2. Click **Sign-in method** tab
3. Find **Anonymous** in the list
4. Click on it
5. Toggle **Enable** to ON
6. Click **Save**

### 4. Verify Setup
1. Go to the **Test** tab in your app
2. Click **Run Tests**
3. All tests should pass ✅

---

## ⚠️ Important Notes

1. **Testing Rules**: Use the open access rules (`if true`) only for development/testing
2. **Production Rules**: Switch to authenticated rules before deploying to production
3. **Anonymous Auth**: Must be enabled for the app to work properly
4. **File Size**: Storage rules limit image uploads to 5MB (adjust if needed)
5. **Security**: Never use open access rules in production!

---

## 🔄 Quick Switch Between Testing and Production

### Testing Mode (Open)
```javascript
allow read, write: if true;
```

### Production Mode (Secure)
```javascript
allow read, write: if request.auth != null;
```

---

## ✅ Verification Checklist

- [ ] Firestore rules updated and published
- [ ] Storage rules updated and published
- [ ] Anonymous authentication enabled
- [ ] Test tab shows all green checkmarks
- [ ] Can register a new user
- [ ] Can recognize faces

---

## 🆘 Troubleshooting

### Error: "Permission denied"
- Check that rules are published (not just saved)
- Verify Anonymous Auth is enabled
- Check that you're using the correct rules version

### Error: "auth/configuration-not-found"
- Enable Anonymous Authentication in Firebase Console
- Wait a few minutes for changes to propagate
- Restart the app

### Error: "Storage permission denied"
- Check Storage rules are published
- Verify file size is under limit
- Check file type is image

