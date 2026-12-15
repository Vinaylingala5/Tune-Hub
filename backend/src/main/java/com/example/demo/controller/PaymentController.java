package com.example.demo.controller;

import java.util.Map;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.entities.Users;
import com.example.demo.services.UserServices;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {

	private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(PaymentController.class);
	private static final String SESSION_ORDER = "razorpayOrderId";

	@Autowired UserServices service;

	@Value("${razorpay.key-id}") private String keyId;
	@Value("${razorpay.key-secret}") private String keySecret;
	@Value("${razorpay.amount:5000}") private int amount;

	@PostMapping("/order")
	public Map<String, Object> createOrder(HttpSession session) {
		try {
			RazorpayClient razorpay = new RazorpayClient(keyId, keySecret);
			JSONObject req = new JSONObject();
			req.put("amount", amount * 100); // paise
			req.put("currency", "INR");
			req.put("receipt", "tunehub_" + System.currentTimeMillis());
			Order order = razorpay.orders.create(req);
			String id = order.get("id").toString();
			session.setAttribute(SESSION_ORDER, id); // /verify only accepts the order this session created
			return Map.of("keyId", keyId, "orderId", id, "amount", order.get("amount"), "currency", "INR");
		} catch (RazorpayException e) {
			log.error("Razorpay order creation failed: {}", e.getMessage());
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not start the payment");
		}
	}

	@PostMapping("/verify")
	public Map<String, Object> verify(@RequestBody Map<String, String> body, Authentication auth, HttpSession session) {
		String orderId = body.get("orderId");
		String expected = (String) session.getAttribute(SESSION_ORDER);
		if (orderId == null || !orderId.equals(expected)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown payment order");
		}
		try {
			JSONObject payload = new JSONObject();
			payload.put("razorpay_order_id", orderId);
			payload.put("razorpay_payment_id", body.get("paymentId"));
			payload.put("razorpay_signature", body.get("signature"));
			if (!Utils.verifyPaymentSignature(payload, keySecret)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment verification failed");
			}
		} catch (RazorpayException e) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment verification failed");
		}
		Users user = service.getUser(auth.getName());
		user.setPremium(true);
		service.updateUser(user);
		session.removeAttribute(SESSION_ORDER); // one order, one upgrade
		return Map.of("premium", true);
	}
}
