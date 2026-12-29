# Phuzion Firestore Security Specification

## 1. Data Invariants
1. **Order Integrity**: Every document in `/orders/{orderId}` has a valid ID, bounded fields, a valid `YYYY-MM-DD` `orderDate`, `1..40` line items, positive `total` (`<= 500000`), and server-assigned `createdAt == request.time`.
2. **No Forged Customer Status/Payment**: Unauthenticated QR customers may only create an order with `status == 'Placed'`, `paymentStatus == 'Pending'`, and no `paymentMethod`.
3. **PII Isolation**: Customer `customerName`, `customerPhone`, and order history in `/orders/{orderId}` are strictly readable, listable, updatable, and deletable ONLY by verified admins (`isAdmin()`).
4. **Menu & Settings Protection**: `/catalog/menu` and `/catalog/settings` are publicly readable (`get` only, no `list`), contain NO secrets/PINs, and are writable ONLY by verified admins with bounded array sizes (`<= 250` items, `<= 20` zones).
5. **Email Spoofing Prevention**: Bootstrapped owner admin check requires `request.auth.token.email_verified == true && request.auth.token.email.lower() == 'anupriya471996@gmail.com'`.
6. **Immutability**: On `/orders/{orderId}` update, `createdAt` and `ref` are immutable, `updatedAt == request.time`, and only `status`, `paymentStatus`, `paymentMethod`, `note`, `updatedAt` may change.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Order Create**: `{ ..., isAdmin: true }` -> blocked by `hasOnly(...)`.
2. **Forged Paid Status on Public Create**: `{ ..., status: 'Placed', paymentStatus: 'Paid', paymentMethod: 'UPI' }` -> blocked by public create check.
3. **Negative or Zero Order Total**: `{ ..., total: -150 }` -> blocked by `total > 0 && total <= 500000`.
4. **Unbounded Items Array (DoW)**: `{ ..., items: [ /* 500 items */ ] }` -> blocked by `items.size() <= 40`.
5. **Spoofed Timestamp on Create**: `{ ..., createdAt: '2020-01-01T00:00:00Z' }` -> blocked by `createdAt == request.time`.
6. **ID Poisoning on Order Create**: `/orders/` + 300-char ID or ID with spaces/slashes -> blocked by `isValidId(orderId)`.
7. **Unauthorized Order List/Scraping**: Unauthenticated or non-admin signed-in user calls `list /orders` -> blocked by `isAdmin()`.
8. **Spoofed Unverified Owner Email**: Signed-in user with `email: 'anupriya471996@gmail.com'`, `email_verified: false` reads `/orders` -> blocked by `email_verified == true`.
9. **Malicious WhatsApp URL Scheme**: `{ ..., whatsappUrl: 'javascript:alert(1)' }` -> blocked by `matches('^(|https://wa\\.me/.*)$')`.
10. **Menu Tampering by Non-Admin**: Non-admin updates `/catalog/menu` -> blocked by `isAdmin()`.
11. **Self-Assigned Admin Role**: Non-admin writes `/admins/{theirUid}` with `{ role: 'admin' }` -> blocked by `isAdmin()`.
12. **Mutating Immutable Order Ref or CreatedAt**: Admin updates `/orders/{id}` changing `ref` or `createdAt` -> blocked by immutability & `affectedKeys().hasOnly(...)`.
