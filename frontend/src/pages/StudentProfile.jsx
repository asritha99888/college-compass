

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./StudentProfile.css";

const initialFormData = {
    full_name: "",
    gender: "",
    category: "",
    home_state: "",
    state_code_of_eligibility: "",

    // Common Rank List (CRL) ranks
    jee_main_rank: "",
    jee_advanced_rank: "",

    // JEE Main category ranks
    jee_main_ews_rank: "",
    jee_main_obc_ncl_rank: "",
    jee_main_sc_rank: "",
    jee_main_st_rank: "",

    // JEE Advanced category ranks
    jee_advanced_ews_rank: "",
    jee_advanced_obc_ncl_rank: "",
    jee_advanced_sc_rank: "",
    jee_advanced_st_rank: ""
};

const categoryRankFields = [
    {
        key: "ews",
        label: "EWS",
        mainField: "jee_main_ews_rank",
        advancedField: "jee_advanced_ews_rank"
    },
    {
        key: "obc",
        label: "OBC-NCL",
        mainField: "jee_main_obc_ncl_rank",
        advancedField: "jee_advanced_obc_ncl_rank"
    },
    {
        key: "sc",
        label: "SC",
        mainField: "jee_main_sc_rank",
        advancedField: "jee_advanced_sc_rank"
    },
    {
        key: "st",
        label: "ST",
        mainField: "jee_main_st_rank",
        advancedField: "jee_advanced_st_rank"
    }
];

function StudentProfile() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(initialFormData);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [message, setMessage] = useState("");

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

            if (error) throw error;

            if (data) {
                const loadedData = {};

                Object.keys(initialFormData).forEach((field) => {
                    loadedData[field] = data[field] ?? "";
                });

                setFormData(loadedData);
            }
        } catch (error) {
            console.error("Profile fetch error:", error);
            setMessage("Unable to load profile.");
        } finally {
            setFetching(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const isValidRank = (rank) => {
        return (
            /^\d+$/.test(String(rank).trim()) &&
            Number(rank) > 0 &&
            Number.isSafeInteger(Number(rank))
        );
    };

    const validateOptionalRanks = () => {
        const optionalFields = [
            "jee_advanced_rank",
            ...categoryRankFields.flatMap((field) => [
                field.mainField,
                field.advancedField
            ])
        ];

        for (const field of optionalFields) {
            const value = formData[field];

            if (value !== "" && !isValidRank(value)) {
                const label = field
                    .replace("jee_main_", "JEE Main ")
                    .replace("jee_advanced_", "JEE Advanced ")
                    .replace("_rank", " rank")
                    .replace("_", "-")
                    .toUpperCase();

                throw new Error(
                    `${label} must be a positive whole number.`
                );
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setMessage("");

        try {
            if (!formData.full_name.trim()) {
                throw new Error("Please enter your full name.");
            }

            if (!formData.gender) {
                throw new Error("Please select your gender.");
            }

            if (!formData.category) {
                throw new Error("Please select your category.");
            }

            if (!formData.home_state) {
                throw new Error("Please select your Home State.");
            }

            if (!formData.state_code_of_eligibility) {
                throw new Error(
                    "Please select your State Code of Eligibility."
                );
            }

            if (!isValidRank(formData.jee_main_rank)) {
                throw new Error(
                    "JEE Main CRL rank must be a positive whole number."
                );
            }

            if (
                formData.jee_advanced_rank &&
                !isValidRank(formData.jee_advanced_rank)
            ) {
                throw new Error(
                    "JEE Advanced CRL rank must be a positive whole number."
                );
            }

            validateOptionalRanks();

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
                state_code_of_eligibility:
                    formData.state_code_of_eligibility,

                // CRL ranks
                jee_main_rank: Number(formData.jee_main_rank),
                jee_advanced_rank: formData.jee_advanced_rank
                    ? Number(formData.jee_advanced_rank)
                    : null,

                // JEE Main category ranks
                jee_main_ews_rank: formData.jee_main_ews_rank
                    ? Number(formData.jee_main_ews_rank)
                    : null,

                jee_main_obc_ncl_rank: formData.jee_main_obc_ncl_rank
                    ? Number(formData.jee_main_obc_ncl_rank)
                    : null,

                jee_main_sc_rank: formData.jee_main_sc_rank
                    ? Number(formData.jee_main_sc_rank)
                    : null,

                jee_main_st_rank: formData.jee_main_st_rank
                    ? Number(formData.jee_main_st_rank)
                    : null,

                // JEE Advanced category ranks
                jee_advanced_ews_rank: formData.jee_advanced_ews_rank
                    ? Number(formData.jee_advanced_ews_rank)
                    : null,

                jee_advanced_obc_ncl_rank:
                    formData.jee_advanced_obc_ncl_rank
                        ? Number(formData.jee_advanced_obc_ncl_rank)
                        : null,

                jee_advanced_sc_rank: formData.jee_advanced_sc_rank
                    ? Number(formData.jee_advanced_sc_rank)
                    : null,

                jee_advanced_st_rank: formData.jee_advanced_st_rank
                    ? Number(formData.jee_advanced_st_rank)
                    : null,

                updated_at: new Date().toISOString()
            };

            const { error } = await supabase
                .from("student_profiles")
                .upsert(profileData, {
                    onConflict: "id"
                });

            if (error) throw error;

            setMessage("Profile saved successfully!");

            setTimeout(() => {
                navigate("/explore");
            }, 1000);
        } catch (error) {
            console.error("Profile save error:", error);
            setMessage(error.message || "Unable to save profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleSkip = () => {
        navigate("/explore");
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
                            <option value="Female">Female</option>
                        </select>
                    </div>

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

                    <div className="form-group">
                        <label>Home State (Residential)</label>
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
                        <small>
                            Your current or permanent residential state.
                        </small>
                    </div>

                    <div className="form-group">
                        <label>State Code of Eligibility</label>
                        <select
                            name="state_code_of_eligibility"
                            value={formData.state_code_of_eligibility}
                            onChange={handleChange}
                            required
                        >
                            <option value="">
                                Select State Code of Eligibility
                            </option>
                            {states.map((state) => (
                                <option key={state} value={state}>
                                    {state}
                                </option>
                            ))}
                        </select>
                        <small>
                            Select the state or UT determined by your
                            Class 12 examination eligibility under
                            JoSAA rules. This is used for HS/OS quota
                            calculations, not necessarily your
                            residential state.
                        </small>
                    </div>

                    <hr />

                    <h2>JEE Main Ranks</h2>

                    <p>
                        Enter your Common Rank List (CRL) rank and,
                        if applicable, your category rank.
                    </p>

                    <div className="form-group">
                        <label>JEE Main CRL Rank</label>
                        <input
                            type="number"
                            name="jee_main_rank"
                            placeholder="Enter JEE Main CRL rank"
                            value={formData.jee_main_rank}
                            onChange={handleChange}
                            min="1"
                            step="1"
                            required
                        />
                    </div>

                    {categoryRankFields.map((field) => (
                        <div className="form-group" key={field.key}>
                            <label>
                                JEE Main {field.label} Category Rank
                                (Optional)
                            </label>
                            <input
                                type="number"
                                name={field.mainField}
                                placeholder={`Enter ${field.label} rank`}
                                value={formData[field.mainField]}
                                onChange={handleChange}
                                min="1"
                                step="1"
                            />
                        </div>
                    ))}

                    <hr />

                    <h2>JEE Advanced Ranks</h2>

                    <p>
                        Enter your JEE Advanced CRL and applicable
                        category rank. These are optional if you
                        have not appeared for JEE Advanced.
                    </p>

                    <div className="form-group">
                        <label>JEE Advanced CRL Rank (Optional)</label>
                        <input
                            type="number"
                            name="jee_advanced_rank"
                            placeholder="Enter JEE Advanced CRL rank"
                            value={formData.jee_advanced_rank}
                            onChange={handleChange}
                            min="1"
                            step="1"
                        />
                    </div>

                    {categoryRankFields.map((field) => (
                        <div className="form-group" key={field.key}>
                            <label>
                                JEE Advanced {field.label} Category Rank
                                (Optional)
                            </label>
                            <input
                                type="number"
                                name={field.advancedField}
                                placeholder={`Enter ${field.label} rank`}
                                value={formData[field.advancedField]}
                                onChange={handleChange}
                                min="1"
                                step="1"
                            />
                        </div>
                    ))}

                    <hr />

                    {message && (
                        <p className="profile-message">
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="save-profile-btn"
                    >
                        {loading ? "Saving..." : "Save Profile"}
                    </button>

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
