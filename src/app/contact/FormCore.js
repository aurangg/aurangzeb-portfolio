"use client";
import Image from "next/image";
import { formURL } from "@/constants/urls";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function FormCore({ formText, completionText }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const response = await fetch(formURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: process.env.NEXT_PUBLIC_CONTACT_API,
        name: e.target.name.value,
        email: e.target.email.value,
        message: e.target.message.value,
      }),
    });
    const result = await response.json();
    if (result.success) {
      setLoading(true);
      setSuccess("Success");
      console.log(result);
    }
  };
  return (
    <form onSubmit={handleSubmit}>
      <div className="input-form">
        <div className="contact-heading">
          <AnimatePresence mode="wait">
            {!success ? (
              <motion.p
                key="form-text"
                className="section-subheading align-center"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                {formText}
              </motion.p>
            ) : (
              <motion.p
                key="completion-text"
                className="section-subheading align-center opacity-1 inquiry-done"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              >
                {completionText}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <div className="row">
          <AnimatePresence mode="wait">
            {success ? (
              <motion.div
                key="success"
                className="row"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              >
                <motion.div
                  className="flex-all"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    ease: [0.23, 1, 0.32, 1],
                    delay: 0.1,
                  }}
                >
                  <Image
                    src="/avatar-with-glow.svg"
                    alt="received"
                    width={256}
                    height={282}
                  />
                </motion.div>
                <div
                  className="create-new-inquiry"
                  onClick={() => {
                    setLoading(false);
                    setSuccess(null);
                    setFormData({ name: "", email: "", message: "" });
                  }}
                >
                  Left something? Send another one
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                className="row"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                <div className="col-lg-6">
                  <input
                    type="text"
                    name="name"
                    placeholder="Your Name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className={`input-field ${loading ? "input-form-disabled" : ""}`}
                    disabled={loading}
                  />
                </div>
                <div className="col-lg-6">
                  <input
                    type="email"
                    name="email"
                    placeholder="Your Email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className={`input-field ${loading ? "input-form-disabled" : ""}`}
                    disabled={loading}
                  />
                </div>
                <div className="col-lg-12">
                  <textarea
                    name="message"
                    placeholder="Your Message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    className={`input-field ${loading ? "input-form-disabled" : ""}`}
                    disabled={loading}
                  />
                </div>
                <div className="col-lg-12">
                  <button type="submit" className="project-btn send-btn">
                    {loading ? "Sending..." : "Send"}
                    {loading && <div className="spinner"></div>}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </form>
  );
}
