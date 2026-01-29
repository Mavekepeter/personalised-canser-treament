import React, { useState } from "react";
import {
  IconChevronRight,
  IconFileUpload,
  IconProgress,
} from "@tabler/icons-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStateContext } from "../../context/index";
import ReactMarkdown from "react-markdown";
import FileUploadModal from "./components/file-upload-modal";
import RecordDetailsHeader from "./components/record-details-header";

const GEMINI_API_KEY = "AIzaSyAJe5oks8HP02XFIboz76Zaa5rQjWxKeOA";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

function SingleRecordDetails() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { updateRecord } = useStateContext();

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [processing, setIsProcessing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(
    state.analysisResult || "",
  );
  const [filename, setFilename] = useState("");
  const [filetype, setFileType] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    console.log("Selected file:", selectedFile);
    setFile(selectedFile);
    setFilename(selectedFile.name);
    setFileType(selectedFile.type);
  };

  const readFileAsBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // Clean Markdown or code block formatting
  const cleanText = (text) => {
    if (!text) return "";
    return text
      .replace(/```(json)?/gi, "")
      .replace(/\u200B/g, "")
      .trim();
  };

  // Upload and analyze file using Gemini 2.0 Flash
  const handleFileUpload = async () => {
    if (!file) return alert("Please select a file first.");
    setUploading(true);
    setUploadSuccess(false);

    try {
      const base64Data = await readFileAsBase64(file);

      const prompt = `
      You are a professional cancer and disease diagnosis expert. 
      Analyze this report and write a detailed, human-readable treatment plan (100–200 words) 
      that includes diagnosis, treatment options, and follow-up recommendations.
      `;

      const requestBody = {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: filetype,
                  data: base64Data,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();
      console.log("Gemini API Response:", data);

      if (data.error) {
        console.error("Gemini Error:", data.error);
        alert(`Gemini API Error: ${data.error.message}`);
        return;
      }

      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No treatment plan generated.";
      const cleanedText = cleanText(text);

      setAnalysisResult(cleanedText);
      console.log("Analysis Result:", cleanedText);

      await updateRecord({
        documentID: state.id,
        analysisResult: cleanedText,
        kanbanRecords: "",
      });

      setUploadSuccess(true);
      setIsModalOpen(false);
      setFile(null);
      setFilename("");
      setFileType("");
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to analyze report. Check console for details.");
    } finally {
      setUploading(false);
    }
  };

  // Generate structured Kanban tasks from treatment plan
  const processTreatmentPlan = async () => {
    if (!analysisResult) return alert("Please analyze a report first.");
    setIsProcessing(true);

    try {
      const prompt = `
      You are a medical task planner. Based on this treatment plan:
      ${analysisResult}

      Create a structured plan with:
      - Todo (tasks to start)
      - Doing (tasks in progress)
      - Done (completed tasks)

      Return the result strictly as JSON.
      `;

      const response = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

      const data = await response.json();
      console.log("Gemini Plan Response:", data);

      if (data.error) {
        console.error("Gemini Error:", data.error);
        alert(`Gemini API Error: ${data.error.message}`);
        return;
      }

      let text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        '{"columns":[],"tasks":[]}';
      text = cleanText(text);

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(text);
      } catch (err) {
        console.error("Failed to parse JSON:", err, text);
        alert("Gemini returned invalid JSON. Check console for details.");
        parsedResponse = { columns: [], tasks: [] };
      }

      await updateRecord({
        documentID: state.id,
        kanbanRecords: text,
      });

      navigate("/screening-schedules", { state: parsedResponse });
    } catch (error) {
      console.error("Error generating plan:", error);
      alert("Failed to generate treatment plan.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-[26px]">
      {/* Upload Button */}
      <button
        type="button"
        onClick={handleOpenModal}
        className="mt-6 inline-flex items-center gap-x-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-50 dark:border-neutral-700 dark:bg-[#13131a] dark:text-white dark:hover:bg-neutral-800"
      >
        <IconFileUpload />
        Upload Reports
      </button>

      {/* File Upload Modal */}
      <FileUploadModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onFileChange={handleFileChange}
        onFileUpload={handleFileUpload}
        uploading={uploading}
        uploadSuccess={uploadSuccess}
        filename={filename}
      />

      <RecordDetailsHeader recordName={state.recordName} />

      {/* Analysis Result Section */}
      <div className="w-full">
        <div className="flex flex-col">
          <div className="-m-1.5 overflow-x-auto">
            <div className="inline-block min-w-full p-1.5 align-middle">
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-[#13131a]">
                <div className="border-b border-gray-200 px-6 py-4 dark:border-neutral-700">
                  <h2 className="text-xl font-semibold text-gray-800 dark:text-neutral-200">
                    Personalized AI-Driven Treatment Plan
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-neutral-400">
                    A tailored medical strategy leveraging Gemini 2.0 Flash AI
                    insights.
                  </p>
                </div>

                <div className="flex w-full flex-col px-6 py-4">
                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                    Analysis Result
                  </h2>
                  <div className="max-h-96 space-y-2 overflow-y-auto text-gray-900 dark:text-gray-100">
                    {uploading ? (
                      <p className="text-gray-600 dark:text-gray-400">
                        Analyzing report...
                      </p>
                    ) : analysisResult && analysisResult.length > 0 ? (
                      <ReactMarkdown key={analysisResult}>
                        {analysisResult}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-gray-600 dark:text-gray-400">
                        No analysis yet.
                      </p>
                    )}
                  </div>

                  <div className="mt-5 grid gap-2 sm:flex">
                    <button
                      type="button"
                      onClick={processTreatmentPlan}
                      disabled={processing || !analysisResult}
                      className="inline-flex items-center gap-x-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
                    >
                      View Treatment Plan
                      {processing ? (
                        <IconProgress
                          size={20}
                          className="animate-spin text-gray-600 dark:text-gray-300"
                        />
                      ) : (
                        <IconChevronRight size={20} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 border-t border-gray-200 px-6 py-4 md:flex md:items-center md:justify-between dark:border-neutral-700"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SingleRecordDetails;
