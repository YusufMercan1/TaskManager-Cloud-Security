package com.yusufmercan.taskmanager.service;

public class LoginRateLimitException extends RuntimeException {
    public LoginRateLimitException() { super("Too many login attempts. Try again later."); }
}
