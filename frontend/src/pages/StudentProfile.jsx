import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";
import "./StudentProfile.css";

function StudentProfile() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        full_name: "",
        gender: "",
        category: "",
        home_state: "",
        jee_main_rank: "",
        jee_advanced_rank: ""
    });

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [message, setMessage] = useState("");

    // Indian States and Union Territories
    const states = [
        "Andhra Pradesh",
        "Arunachal Pradesh",
        "Assam",
        "Bihar",
        "Chhattisgarh",
        "Goa",
        "Gujarat",
        "Haryana",
        "Himachal Pradesh",
        "Jharkhand",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Manipur",
        "Meghalaya",
        "Mizoram",
        "Nagaland",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Sikkim",
        "Tamil Nadu",
        "Telangana",
        "Tripura",
        "Uttar Pradesh",
        "Uttarakhand",
        "West Bengal",
        "Delhi",
        "Jammu and Kashmir",
        "Ladakh",
        "Puducherry",
        "Chandigarh",
        "Andaman and Nicobar Islands",
        "Dadra and Nagar Haveli and Daman and Diu",
        "Lakshadweep"
    ];

    // Fetch existing student profile
    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {

        try {

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError || !user) {
                setMessage("Please login to continue.");
                return;
            }

            const { data, error } = await supabase
                .from("student_profiles")
                .select("*")
                .eq("id", user.id)
                .maybeSingle();

            if (error) {
                throw error;
            }

            if (data) {
                setFormData({
                    full_name: data.full_name || "",
                    gender: data.gender || "",
                    category: data.category || "",
                    home_state: data.home_state || "",
                    jee_main_rank: data.jee_main_rank || "",
                    jee_advanced_rank: data.jee_advanced_rank || ""
                });
            }

        } catch (error) {

            console.error("Profile fetch error:", error);
            setMessage("Unable to load profile.");

        } finally {
            setFetching(false);
        }
    };

    // Handle input changes
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Save student profile
    const handleSubmit = async (e) => {

        e.preventDefault();

        setLoading(true);
        setMessage("");

        try {

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError || !user) {
                throw new Error("Please login first.");
            }

            const profileData = {
                id: user.id,
                full_name: formData.full_name.trim(),
                gender: formData.gender,
                category: formData.category,
                home_state: formData.home_state,
                jee_main_rank: Number(formData.jee_main_rank),
                jee_advanced_rank: formData.jee_advanced_rank
                    ? Number(formData.jee_advanced_rank)
                    : null,
                updated_at: new Date().toISOString()
            };

            const { error } = await supabase
                .from("student_profiles")
                .upsert(profileData, {
                    onConflict: "id"
                });

            if (error) {
                throw error;
            }

            setMessage("Profile saved successfully!");

            setTimeout(() => {
                navigate("/dashboard");
            }, 1000);

        } catch (error) {

            console.error("Profile save error:", error);
            setMessage(error.message || "Unable to save profile.");

        } finally {
            setLoading(false);
        }
    };

    // Skip profile and go to dashboard
    const handleSkip = () => {
        navigate("/dashboard");
    };

    if (fetching) {
        return (
            <div className="student-profile-container">
                <p>Loading profile...</p>
            </div>
        );
    }

    return (

        <div className="student-profile-container">

            <div className="profile-card">

                <h1>Student Profile</h1>

                <p className="profile-description">
                    Complete your profile to receive personalized
                    college recommendations.
                </p>

                <form onSubmit={handleSubmit}>

                    {/* Full Name */}
                    <div className="form-group">

                        <label>Full Name</label>

                        <input
                            type="text"
                            name="full_name"
                            placeholder="Enter your full name"
                            value={formData.full_name}
                            onChange={handleChange}
                            required
                        />

                    </div>

                    {/* Gender */}
                    <div className="form-group">

                        <label>Gender</label>

                        <select
                            name="gender"
                            value={formData.gender}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Gender</option>

                            <option value="Gender-Neutral">
                                Gender-Neutral
                            </option>

                            <option value="Female">
                                Female
                            </option>

                        </select>

                    </div>

                    {/* Category */}
                    <div className="form-group">

                        <label>Category</label>

                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Category</option>

                            <option value="OPEN">OPEN</option>
                            <option value="EWS">EWS</option>
                            <option value="OBC-NCL">OBC-NCL</option>
                            <option value="SC">SC</option>
                            <option value="ST">ST</option>

                        </select>

                    </div>

                    {/* Home State */}
                    <div className="form-group">

                        <label>Home State</label>

                        <select
                            name="home_state"
                            value={formData.home_state}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Home State</option>

                            {states.map((state) => (
                                <option key={state} value={state}>
                                    {state}
                                </option>
                            ))}

                        </select>

                    </div>

                    {/* JEE Main Rank */}
                    <div className="form-group">

                        <label>JEE Main Rank</label>

                        <input
                            type="number"
                            name="jee_main_rank"
                            placeholder="Enter JEE Main rank"
                            value={formData.jee_main_rank}
                            onChange={handleChange}
                            min="1"
                            required
                        />

                    </div>

                    {/* JEE Advanced Rank */}
                    <div className="form-group">

                        <label>
                            JEE Advanced Rank (Optional)
                        </label>

                        <input
                            type="number"
                            name="jee_advanced_rank"
                            placeholder="Enter JEE Advanced rank"
                            value={formData.jee_advanced_rank}
                            onChange={handleChange}
                            min="1"
                        />

                    </div>

                    {/* Success or Error Message */}
                    {message && (
                        <p className="profile-message">
                            {message}
                        </p>
                    )}

                    {/* Save Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="save-profile-btn"
                    >
                        {loading ? "Saving..." : "Save Profile"}
                    </button>

                    {/* Skip Button */}
                    <button
                        type="button"
                        className="skip-profile-btn"
                        onClick={handleSkip}
                    >
                        Skip for Now →
                    </button>

                </form>

            </div>

        </div>

    );
}

export default StudentProfile;